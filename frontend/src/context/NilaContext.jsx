import { createContext, useContext, useState, useCallback } from 'react'
import { sendAgentMessage } from '../api/client'

const NilaContext = createContext(null)

export function NilaProvider({ children }) {
  const [isAwake, setIsAwake] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [lastMessage, setLastMessage] = useState('')
  const [pendingPrefill, setPendingPrefill] = useState(null)
  const [pendingRoute, setPendingRoute] = useState(null)

  const wake = useCallback(() => setIsAwake(true), [])
  const sleep = useCallback(() => setIsAwake(false), [])

  const speak = useCallback((text, lang = 'en-US') => {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = lang === 'ta' ? 'ta-IN' : 'en-US'
    utter.rate = 1.0
    utter.pitch = 1.1
    setIsSpeaking(true)
    utter.onend = () => setIsSpeaking(false)
    utter.onerror = () => setIsSpeaking(false)
    window.speechSynthesis.speak(utter)
    setLastMessage(text)
  }, [])

  const processMessage = useCallback(
    async (text, language = 'en', navigate = null) => {
      try {
        const res = await sendAgentMessage(text, language)
        const { message, route, prefill, action } = res.data
        speak(message, language)
        if (prefill) setPendingPrefill(prefill)
        if (route && navigate) {
          setTimeout(() => navigate(route), 600)
        } else if (route) {
          setPendingRoute(route)
        }
        return res.data
      } catch (err) {
        const errMsg = 'Sorry, I encountered an error. Please try again.'
        speak(errMsg)
        return null
      }
    },
    [speak]
  )

  return (
    <NilaContext.Provider
      value={{
        isAwake, wake, sleep,
        isSpeaking, isListening, setIsListening,
        lastMessage, speak,
        processMessage,
        pendingPrefill, setPendingPrefill,
        pendingRoute, setPendingRoute,
      }}
    >
      {children}
    </NilaContext.Provider>
  )
}

export const useNila = () => useContext(NilaContext)
