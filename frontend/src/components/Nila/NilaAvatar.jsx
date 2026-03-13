import { motion, AnimatePresence } from 'framer-motion'
import { useNila } from '../../context/NilaContext'

// SVG anime-style avatar
export default function NilaAvatar({ size = 80 }) {
  const { isSpeaking, isListening } = useNila()

  return (
    <motion.div
      className="relative"
      style={{ width: size, height: size }}
      animate={
        isSpeaking
          ? { scale: [1, 1.05, 1], rotate: [-1, 1, -1] }
          : isListening
          ? { scale: [1, 1.02, 1] }
          : { scale: 1, rotate: 0 }
      }
      transition={{ duration: 0.6, repeat: isSpeaking || isListening ? Infinity : 0 }}
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
      >
        {/* Glow effect */}
        <defs>
          <radialGradient id="faceGrad" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#f59e0b" />
          </radialGradient>
          <radialGradient id="bgGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.1" />
          </radialGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background circle */}
        <circle cx="60" cy="60" r="58" fill="url(#bgGrad)" />
        <circle cx="60" cy="60" r="55" fill="rgba(30,58,120,0.8)" />

        {/* Hair */}
        <ellipse cx="60" cy="42" rx="30" ry="32" fill="#1a1a2e" />
        <path d="M30 50 Q25 35 35 25 Q45 15 60 18 Q75 15 85 25 Q95 35 90 50" fill="#1a1a2e" />
        {/* Side hair strands */}
        <path d="M32 55 Q20 65 25 80 Q28 88 34 85" fill="#1a1a2e" stroke="none" />
        <path d="M88 55 Q100 65 95 80 Q92 88 86 85" fill="#1a1a2e" stroke="none" />

        {/* Face */}
        <ellipse cx="60" cy="60" rx="26" ry="28" fill="url(#faceGrad)" />

        {/* Eyes */}
        <AnimatePresence>
          {!isSpeaking ? (
            <>
              {/* Left eye */}
              <ellipse cx="50" cy="55" rx="5" ry="6" fill="#1a1a2e" />
              <circle cx="51.5" cy="53.5" r="1.5" fill="white" />
              {/* Right eye */}
              <ellipse cx="70" cy="55" rx="5" ry="6" fill="#1a1a2e" />
              <circle cx="71.5" cy="53.5" r="1.5" fill="white" />
              {/* Eye shine */}
              <circle cx="49" cy="52" r="1" fill="rgba(255,255,255,0.7)" />
              <circle cx="69" cy="52" r="1" fill="rgba(255,255,255,0.7)" />
            </>
          ) : (
            <>
              {/* Closed/happy eyes when speaking */}
              <path d="M45 55 Q50 51 55 55" stroke="#1a1a2e" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              <path d="M65 55 Q70 51 75 55" stroke="#1a1a2e" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            </>
          )}
        </AnimatePresence>

        {/* Eyebrows */}
        <path d="M44 48 Q50 45 56 47" stroke="#5c3d1e" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <path d="M64 47 Q70 45 76 48" stroke="#5c3d1e" strokeWidth="1.5" strokeLinecap="round" fill="none" />

        {/* Nose */}
        <ellipse cx="60" cy="63" rx="2" ry="1.5" fill="#e8956d" fillOpacity="0.5" />

        {/* Mouth */}
        <motion.path
          d={isSpeaking ? "M53 70 Q60 76 67 70" : "M53 69 Q60 74 67 69"}
          stroke="#c0392b"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
          animate={{ d: isSpeaking ? "M53 70 Q60 76 67 70" : "M53 69 Q60 74 67 69" }}
          transition={{ duration: 0.2 }}
        />

        {/* Blush */}
        <ellipse cx="44" cy="65" rx="5" ry="3" fill="#f87171" fillOpacity="0.35" />
        <ellipse cx="76" cy="65" rx="5" ry="3" fill="#f87171" fillOpacity="0.35" />

        {/* Hair accessories - star pin */}
        <circle cx="75" cy="30" r="4" fill="#fbbf24" filter="url(#glow)" />
        <path d="M75 26 L76 29 L79 29 L77 31 L78 34 L75 32 L72 34 L73 31 L71 29 L74 29 Z"
          fill="#f59e0b" />

        {/* Collar / clothing hint */}
        <path d="M40 85 Q60 92 80 85 L82 120 L38 120 Z" fill="#4f46e5" />
        <path d="M52 85 L60 95 L68 85" fill="#6366f1" />

        {/* Speaking animation dots */}
        {isSpeaking && (
          <>
            <motion.circle cx="54" cy="73" r="1.5" fill="#ef4444"
              animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.5, repeat: Infinity, delay: 0 }} />
            <motion.circle cx="60" cy="74" r="1.5" fill="#ef4444"
              animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.5, repeat: Infinity, delay: 0.15 }} />
            <motion.circle cx="66" cy="73" r="1.5" fill="#ef4444"
              animate={{ opacity: [0, 1, 0] }} transition={{ duration: 0.5, repeat: Infinity, delay: 0.3 }} />
          </>
        )}

        {/* Listening pulse ring */}
        {isListening && (
          <motion.circle
            cx="60" cy="60" r="57"
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2"
            animate={{ opacity: [0.8, 0], scale: [1, 1.1] }}
            transition={{ duration: 1, repeat: Infinity }}
            style={{ transformOrigin: '60px 60px' }}
          />
        )}
      </svg>
    </motion.div>
  )
}
