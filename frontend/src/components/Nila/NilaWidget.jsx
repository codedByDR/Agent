import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, MicOff, MessageCircle, X, Send, Globe } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import NilaAvatar from './NilaAvatar'
import { useNila } from '../../context/NilaContext'
import { useVoice } from '../../hooks/useVoice'

export default function NilaWidget() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [inputText, setInputText] = useState('')
  const [chatHistory, setChatHistory] = useState([
    { from: 'nila', text: 'Hi! I\'m Nila 👋 How can I help you today? You can ask me to raise a request, track your requests, or navigate anywhere.', lang: 'en' }
  ])
  const [language, setLanguage] = useState('en')
  const chatEndRef = useRef(null)
  const nila = useNila()
  const { isListening, transcript, startListening, stopListening, sendText } = useVoice(navigate)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory])

  // Watch for pending route changes from agent
  useEffect(() => {
    if (nila.pendingRoute) {
      navigate(nila.pendingRoute)
      nila.setPendingRoute(null)
    }
  }, [nila.pendingRoute, navigate, nila])

  const handleSend = async () => {
    const text = inputText.trim()
    if (!text) return
    setInputText('')
    setChatHistory((h) => [...h, { from: 'user', text }])

    const result = await sendText(text, language)
    if (result?.message) {
      setChatHistory((h) => [...h, { from: 'nila', text: result.message, lang: language }])
    }
  }

  const toggleVoice = () => {
    if (isListening) stopListening()
    else startListening()
  }

  const toggleLang = () => setLanguage((l) => (l === 'en' ? 'ta' : 'en'))

  return (
    <>
      {/* Floating button */}
      <motion.div
        className="fixed bottom-6 right-6 z-50 cursor-pointer"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen((o) => !o)}
      >
        <motion.div
          className="relative"
          animate={nila.isAwake ? { y: [0, -8, 0] } : {}}
          transition={{ duration: 1.5, repeat: nila.isAwake ? Infinity : 0 }}
        >
          {/* Glow ring */}
          <motion.div
            className="absolute inset-0 rounded-full bg-blue-500"
            animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0, 0.4] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <div className="relative rounded-full p-1 bg-gradient-to-br from-blue-600 to-purple-600 shadow-2xl">
            <NilaAvatar size={64} />
          </div>
          {/* Speaking/listening indicator */}
          {(nila.isSpeaking || isListening) && (
            <motion.div
              className="absolute -top-1 -right-1 w-4 h-4 rounded-full"
              style={{ background: nila.isSpeaking ? '#10b981' : '#3b82f6' }}
              animate={{ scale: [1, 1.3, 1] }}
              transition={{ duration: 0.6, repeat: Infinity }}
            />
          )}
        </motion.div>
      </motion.div>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed bottom-24 right-6 z-50 w-80 rounded-2xl overflow-hidden shadow-2xl"
            style={{
              background: 'rgba(15, 23, 42, 0.95)',
              border: '1px solid rgba(99, 102, 241, 0.3)',
              backdropFilter: 'blur(20px)',
            }}
          >
            {/* Header */}
            <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border-b border-white/10">
              <NilaAvatar size={40} />
              <div className="flex-1">
                <p className="font-semibold text-white text-sm">Nila</p>
                <p className="text-xs text-blue-300">
                  {isListening ? '🎙️ Listening…' : nila.isSpeaking ? '💬 Speaking…' : '● Online'}
                </p>
              </div>
              <button onClick={toggleLang} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors" title="Toggle language">
                <Globe size={14} className="text-blue-300" />
                <span className="text-xs text-blue-300 ml-1">{language.toUpperCase()}</span>
              </button>
              <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
                <X size={16} className="text-slate-400" />
              </button>
            </div>

            {/* Chat history */}
            <div className="h-64 overflow-y-auto p-4 space-y-3">
              {chatHistory.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                      msg.from === 'user'
                        ? 'bg-blue-600 text-white rounded-tr-sm'
                        : 'bg-white/10 text-slate-200 rounded-tl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                </motion.div>
              ))}
              {isListening && transcript && (
                <div className="flex justify-end">
                  <div className="max-w-[85%] px-3 py-2 rounded-2xl text-xs bg-blue-600/50 text-white italic">
                    {transcript}…
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-white/10 flex gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={language === 'ta' ? 'தமிழில் கேளுங்கள்…' : 'Ask Nila anything…'}
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={toggleVoice}
                className={`p-2 rounded-xl transition-colors ${
                  isListening ? 'bg-red-500/20 text-red-400' : 'bg-white/5 text-slate-400 hover:bg-white/10'
                }`}
              >
                {isListening ? <MicOff size={16} /> : <Mic size={16} />}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleSend}
                disabled={!inputText.trim()}
                className="p-2 rounded-xl bg-blue-600 text-white disabled:opacity-40 hover:bg-blue-500 transition-colors"
              >
                <Send size={16} />
              </motion.button>
            </div>

            {/* Wake word hint */}
            <p className="text-center text-xs text-slate-600 pb-2">
              Say "Hi Nila" to activate voice
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
