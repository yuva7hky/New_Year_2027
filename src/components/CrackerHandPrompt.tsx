import React from 'react';
import { motion } from 'framer-motion';
import { Hand } from 'lucide-react';
import { getCrackerAnchor } from '../canvas/cityRenderer';

interface CrackerHandPromptProps {
  viewportWidth: number;
  viewportHeight: number;
  isReceiver: boolean;
  recipientName?: string;
  onIgnite: () => void;
}

export const CrackerHandPrompt: React.FC<CrackerHandPromptProps> = ({
  viewportWidth,
  viewportHeight,
  isReceiver,
  recipientName,
  onIgnite,
}) => {
  const anchor = getCrackerAnchor(viewportWidth, viewportHeight);

  return (
    <div className="fixed inset-0 z-30 pointer-events-none">
      {/* Subtle top greeting pill for Receiver */}
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="absolute top-14 sm:top-16 inset-x-0 flex justify-center px-4"
      >
        <div className="liquid-glass-pill rounded-full px-4 py-2 text-center max-w-[90vw]">
          <p className="text-xs sm:text-sm text-amber-100/95 font-medium">
            {isReceiver
              ? `✨ A New Year 2027 surprise awaits${recipientName ? ` for ${recipientName}` : ''}!`
              : '🎇 Your surprise is ready! Light the cracker to preview'}
          </p>
        </div>
      </motion.div>

      {/* Interactive Wick Hitbox + Liquid Glassmorphism Hand Indicator */}
      <button
        type="button"
        onClick={onIgnite}
        aria-label="Light the cracker"
        style={{
          left: `${anchor.wickTipX}px`,
          top: `${anchor.wickTipY}px`,
        }}
        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 group focus:outline-none cursor-pointer"
      >
        {/* Expanding pulse rings around wick tip */}
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-amber-300/65 animate-ping" />
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-amber-400/20 blur-md" />

        {/* Invisible generous touch target for mobile fingers */}
        <span className="block w-24 h-24 rounded-full" />

        {/* Liquid Glassmorphism Hand + Label pointing right to the wick */}
        <motion.div
          animate={{ x: [6, -2, 6], y: [8, 0, 8], scale: [1, 0.94, 1] }}
          transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute left-1/2 top-1/2 translate-x-1 -translate-y-1 flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-2 pointer-events-none"
        >
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl liquid-glass flex items-center justify-center border border-amber-200/50 shadow-[0_8px_25px_rgba(251,191,36,0.35)]">
            <Hand className="w-5 h-5 sm:w-6 sm:h-6 text-amber-200 -rotate-12" />
          </div>
          <div className="liquid-glass-pill rounded-full px-3 py-1.5 whitespace-nowrap -translate-x-8 sm:translate-x-0">
            <span className="text-[11px] sm:text-xs font-semibold text-amber-100">
              Light the cracker ✨
            </span>
          </div>
        </motion.div>
      </button>

      {/* Also allow tapping the cracker body itself */}
      <button
        type="button"
        onClick={onIgnite}
        aria-label="Ignite firework"
        style={{
          left: `${anchor.cx}px`,
          top: `${anchor.baseY - anchor.bodyH * 0.4}px`,
        }}
        className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-20 h-24 rounded-full bg-transparent cursor-pointer"
      />
    </div>
  );
};
