import { useRef, useState, useCallback, useEffect } from 'react'
import { useNila } from '../context/NilaContext'

const WAKE_WORD = 'hi nila'

export function useVoice(navigate) {
  const recognitionRef = useRef(null)
  const [transcript, setTranscript] = useState('')
  const [isListening, setIsListening] = useState(false)
  const { wake, processMessage, setIsListening: setNilaListening } = useNila()

  const startListening = useCallback(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) return

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.continuous = true
    recognition.interimResults = true

    let woken = false
    let buffer = ''

    recognition.onresult = (event) => {
      let interim = ''
      let final = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) {
          final += result[0].transcript.toLowerCase()
        } else {
          interim += result[0].transcript.toLowerCase()
        }
      }

      const combined = (buffer + final + interim).toLowerCase()
      setTranscript(combined)

      if (!woken && combined.includes(WAKE_WORD)) {
        woken = true
        buffer = ''
        wake()
        setNilaListening(true)
        return
      }

      if (woken && final) {
        const command = final.trim()
        buffer = ''
        woken = false
        setNilaListening(false)
        if (command) processMessage(command, 'en', navigate)
      }

      buffer = final
    }

    recognition.onerror = () => {
      setIsListening(false)
      setNilaListening(false)
    }
    recognition.onend = () => {
      setIsListening(false)
      setNilaListening(false)
    }

    recognitionRef.current = recognition
    recognition.start()
    setIsListening(true)
  }, [wake, processMessage, navigate, setNilaListening])

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop()
    setIsListening(false)
    setNilaListening(false)
  }, [setNilaListening])

  const sendText = useCallback(
    (text, lang = 'en') => processMessage(text, lang, navigate),
    [processMessage, navigate]
  )

  useEffect(() => () => recognitionRef.current?.stop(), [])

  return { isListening, transcript, startListening, stopListening, sendText }
}
