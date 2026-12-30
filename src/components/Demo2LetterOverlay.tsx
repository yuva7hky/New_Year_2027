import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { AppStage } from '../types/wish';

interface Demo2LetterOverlayProps {
  stage: AppStage;
  name: string;
  message: string;
  photoUrl: string;
  onEnvelopeDone: () => void;
  onLetterDone: () => void;
}

export const Demo2LetterOverlay: React.FC<Demo2LetterOverlayProps> = ({
  stage,
  name,
  message,
  photoUrl,
  onEnvelopeDone,
  onLetterDone,
}) => {
  const [flapOpen, setFlapOpen] = useState(false);
  const [typedCount, setTypedCount] = useState(0);
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);

  const cleanName = name.trim() || 'Friend';
  const cleanMsg =
    message.trim() || 'Wishing you endless joy, peace & magic in 2027!';

  const fullText = useMemo(() => {
    return `Dear ${cleanName},\n${cleanMsg}`;
  }, [cleanName, cleanMsg]);

  // Split into individual words for the exact `words.turnInto(lantern)` swirl animation
  const morphTokens = useMemo(() => {
    const dearWords = `Dear ${cleanName},`.split(/\s+/).map((w, idx) => ({
      text: w,
      isDear: true,
      id: `dear-${idx}`,
      dir: idx % 2 === 0 ? -1 : 1,
      delay: idx * 0.045,
    }));
    const bodyWords = cleanMsg.split(/\s+/).map((w, idx) => ({
      text: w,
      isDear: false,
      id: `body-${idx}`,
      dir: idx % 2 === 0 ? 1 : -1,
      delay: Math.min(0.45, idx * 0.025),
    }));
    return { dearWords, bodyWords };
  }, [cleanName, cleanMsg]);

  // Envelope stage timing: shimmer -> flap open -> transition to letter
  useEffect(() => {
    if (stage !== 'demo2-envelope') {
      setFlapOpen(false);
      return;
    }

    const openTimer = setTimeout(() => {
      setFlapOpen(true);
    }, 2100);

    const doneTimer = setTimeout(() => {
      onEnvelopeDone();
    }, 3700);

    return () => {
      clearTimeout(openTimer);
      clearTimeout(doneTimer);
    };
  }, [stage, onEnvelopeDone]);

  // Letter stage typing + smooth auto-scroll -> triggers morph stage
  useEffect(() => {
    if (stage !== 'demo2-letter') {
      if (stage !== 'demo2-morph') {
        setTypedCount(0);
      }
      return;
    }

    const totalChars = fullText.length;
    const stepMs = Math.max(18, Math.min(40, Math.round(4000 / Math.max(totalChars, 1))));
    let current = 0;

    const interval = setInterval(() => {
      current += 1;
      setTypedCount(current);
      if (scrollBoxRef.current) {
        scrollBoxRef.current.scrollTo({
          top: scrollBoxRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }
      if (current >= totalChars) {
        clearInterval(interval);
      }
    }, stepMs);

    const typingDuration = totalChars * stepMs;
    const morphTimer = setTimeout(() => {
      onLetterDone();
    }, typingDuration + 2000);

    return () => {
      clearInterval(interval);
      clearTimeout(morphTimer);
    };
  }, [stage, fullText, onLetterDone]);

  const visibleText = fullText.slice(0, typedCount);
  const [dearLine, ...bodyLines] = visibleText.split('\n');
  const bodyText = bodyLines.join('\n');

  const isLetterOrMorph = stage === 'demo2-letter' || stage === 'demo2-morph';
  const isMorphing = stage === 'demo2-morph';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-4">
      <AnimatePresence mode="wait">
        {/* PHASE 1: Pink Wireframe Envelope with Rose Seal & "for <Name>" */}
        {stage === 'demo2-envelope' && (
          <motion.div
            key="envelope-stage"
            initial={{ opacity: 0, scale: 0.82, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 40 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center"
          >
            <div
              className="relative w-[84vw] max-w-[340px] sm:max-w-[390px] aspect-[1.45/1]"
              style={{ perspective: '1000px' }}
            >
              {/* Inner rising glow card peeking out when flap opens */}
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={flapOpen ? { y: -42, opacity: 1 } : { y: 10, opacity: 0 }}
                transition={{ duration: 1.0, ease: 'easeOut' }}
                className="absolute inset-x-4 top-2 bottom-4 rounded-xl bg-gradient-to-b from-rose-950/95 via-pink-900/90 to-rose-950/95 border border-pink-400/50 shadow-[0_0_30px_rgba(236,72,153,0.45)] flex items-center justify-center overflow-hidden"
              >
                <div className="w-12 h-12 rounded-full overflow-hidden border border-pink-300/60 opacity-80">
                  <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
                </div>
              </motion.div>

              {/* Wireframe Pink Envelope Body */}
              <div
                className="absolute inset-0 rounded-xl overflow-hidden border border-pink-400/75 shadow-[0_0_45px_rgba(236,72,153,0.45),inset_0_0_30px_rgba(244,114,182,0.3)]"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(190,24,93,0.48) 0%, rgba(236,72,153,0.28) 50%, rgba(157,23,77,0.52) 100%)',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <svg
                  className="absolute inset-0 w-full h-full opacity-55"
                  viewBox="0 0 360 248"
                  preserveAspectRatio="none"
                >
                  <defs>
                    <pattern id="pinkMesh" width="14" height="14" patternUnits="userSpaceOnUse">
                      <path
                        d="M 14 0 L 0 14 M 0 0 L 14 14"
                        stroke="#f472b6"
                        strokeWidth="0.55"
                        opacity="0.55"
                      />
                    </pattern>
                  </defs>
                  <rect width="360" height="248" fill="url(#pinkMesh)" />
                  <path
                    d="M 0 0 L 180 132 L 360 0"
                    fill="none"
                    stroke="#f9a8d4"
                    strokeWidth="1.5"
                    opacity="0.8"
                  />
                  <path
                    d="M 0 248 L 140 120 M 360 248 L 220 120"
                    fill="none"
                    stroke="#f472b6"
                    strokeWidth="1.2"
                    opacity="0.65"
                  />
                </svg>

                <div className="absolute inset-x-0 bottom-4 sm:bottom-5 text-center z-10 px-4">
                  <p
                    className="font-script text-3xl sm:text-4xl text-pink-50 tracking-wide"
                    style={{
                      textShadow: '0 0 16px rgba(244, 114, 182, 0.9), 0 2px 6px rgba(0,0,0,0.6)',
                    }}
                  >
                    for {name.trim() || 'You'}
                  </p>
                </div>
              </div>

              {/* Top Triangular Envelope Flap */}
              <motion.div
                animate={flapOpen ? { rotateX: 165, opacity: 0.7 } : { rotateX: 0, opacity: 1 }}
                transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: 'top center', transformStyle: 'preserve-3d' }}
                className="absolute inset-x-0 top-0 h-[56%] z-20 pointer-events-none"
              >
                <svg
                  className="w-full h-full drop-shadow-[0_6px_14px_rgba(236,72,153,0.45)]"
                  viewBox="0 0 360 140"
                  preserveAspectRatio="none"
                >
                  <polygon
                    points="0,0 360,0 180,136"
                    fill="rgba(219, 39, 119, 0.36)"
                    stroke="#f9a8d4"
                    strokeWidth="1.8"
                  />
                </svg>
              </motion.div>

              {/* Glowing Rose Wax Seal in Center */}
              <motion.div
                animate={flapOpen ? { scale: 0.65, opacity: 0, y: -24 } : { scale: [1, 1.06, 1], opacity: 1 }}
                transition={
                  flapOpen
                    ? { duration: 0.5 }
                    : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                }
                className="absolute left-1/2 top-[50%] -translate-x-1/2 -translate-y-1/2 z-30"
              >
                <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center bg-gradient-to-br from-rose-400 via-rose-600 to-pink-900 shadow-[0_0_28px_rgba(244,63,94,0.9),inset_0_2px_6px_rgba(255,255,255,0.45)] border border-rose-300/60">
                  <svg viewBox="0 0 64 64" className="w-9 h-9 sm:w-10 sm:h-10 text-rose-100">
                    <circle cx="32" cy="32" r="22" fill="rgba(136,19,55,0.45)" />
                    <path
                      d="M32 16c6 0 11 4 11 10 0 7-6 11-11 11-6 0-10-4-10-9 0-5 4-8 8-8 4 0 7 3 7 6 0 4-3 6-6 6-2 0-4-1.5-4-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M20 34c3 8 10 13 18 11 6-1.5 11-7 11-14"
                      fill="none"
                      stroke="rgba(254,205,211,0.85)"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </motion.div>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.9, duration: 0.8 }}
              className="mt-5 font-script text-3xl sm:text-4xl text-pink-100/95"
              style={{ textShadow: '0 0 22px rgba(244, 114, 182, 0.7)' }}
            >
              Happy New Year
            </motion.p>
          </motion.div>
        )}

        {/* PHASE 2 & 3: Opened Letter -> Exact `words.turnInto(lantern)` Morph */}
        {isLetterOrMorph && (
          <motion.div
            key="letter-stage"
            initial={{ opacity: 0, y: 55, scale: 0.88 }}
            animate={
              isMorphing
                ? {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    backgroundColor: 'rgba(88, 12, 48, 0)',
                    borderColor: 'rgba(244, 114, 182, 0)',
                    boxShadow: '0 0 0 rgba(0,0,0,0)',
                  }
                : {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                  }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto w-[88vw] max-w-[385px] sm:max-w-[430px] max-h-[82dvh] flex flex-col rounded-2xl p-3 sm:p-4 border border-pink-400/60 shadow-[0_0_55px_rgba(236,72,153,0.42),inset_0_0_32px_rgba(244,114,182,0.22)]"
            style={{
              background: isMorphing
                ? 'transparent'
                : 'linear-gradient(165deg, rgba(88, 12, 48, 0.88) 0%, rgba(131, 24, 67, 0.82) 50%, rgba(65, 9, 36, 0.9) 100%)',
              backdropFilter: isMorphing ? 'none' : 'blur(18px)',
            }}
          >
            {/* Uploaded Photo Frame -> softly radial-feathers and glides into center lantern during morph */}
            <motion.div
              animate={
                isMorphing
                  ? {
                      scale: 0.72,
                      y: 34,
                      opacity: [1, 0.85, 0],
                      borderColor: 'rgba(244, 114, 182, 0)',
                    }
                  : { scale: 1, y: 0, opacity: 1 }
              }
              transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
              style={
                isMorphing
                  ? {
                      WebkitMaskImage:
                        'radial-gradient(circle at center, rgba(0,0,0,1) 28%, rgba(0,0,0,0.4) 62%, rgba(0,0,0,0) 86%)',
                      maskImage:
                        'radial-gradient(circle at center, rgba(0,0,0,1) 28%, rgba(0,0,0,0.4) 62%, rgba(0,0,0,0) 86%)',
                    }
                  : undefined
              }
              className="relative w-full aspect-[4/3] sm:aspect-[16/12] rounded-xl overflow-hidden border border-pink-300/55 shadow-[0_0_24px_rgba(244,114,182,0.35)] shrink-0"
            >
              <img src={photoUrl} alt={name} className="w-full h-full object-cover" />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at center, rgba(244,114,182,0.06) 45%, rgba(131,24,67,0.42) 100%)',
                }}
              />
            </motion.div>

            {/* Handwritten Message -> swirls word-by-word into golden/pink lantern threads */}
            <div
              ref={scrollBoxRef}
              className="letter-scroll mt-3 sm:mt-4 px-2 py-1 overflow-y-auto overflow-x-hidden flex-1 text-center"
            >
              {!isMorphing ? (
                <>
                  <p
                    className="font-script text-3xl sm:text-[34px] leading-snug text-pink-100"
                    style={{ textShadow: '0 0 14px rgba(244,114,182,0.55)' }}
                  >
                    {dearLine}
                  </p>
                  <p
                    className="mt-1.5 font-script text-2xl sm:text-[27px] leading-relaxed text-rose-50/95 whitespace-pre-wrap break-words"
                    style={{ textShadow: '0 0 10px rgba(244,114,182,0.4)' }}
                  >
                    {bodyText}
                    {typedCount < fullText.length && (
                      <span className="inline-block w-0.5 h-5 ml-1 bg-pink-200 animate-pulse align-middle" />
                    )}
                  </p>
                </>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap justify-center gap-x-2">
                    {morphTokens.dearWords.map((tok) => (
                      <motion.span
                        key={tok.id}
                        initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
                        animate={{
                          x: [0, tok.dir * 38, -tok.dir * 16, 0],
                          y: [0, -18, 24, 52],
                          rotate: [0, tok.dir * 26, -tok.dir * 18, tok.dir * 45],
                          scale: [1, 0.9, 0.55, 0.2],
                          opacity: [1, 0.9, 0.45, 0],
                          color: ['#fce7f3', '#f472b6', '#fde047', '#fb923c'],
                        }}
                        transition={{
                          duration: 1.35,
                          delay: tok.delay,
                          ease: 'easeInOut',
                        }}
                        className="inline-block font-script text-3xl sm:text-[34px]"
                        style={{ textShadow: '0 0 16px rgba(251, 191, 36, 0.7)' }}
                      >
                        {tok.text}
                      </motion.span>
                    ))}
                  </div>
                  <div className="flex flex-wrap justify-center gap-x-1.5 gap-y-0.5">
                    {morphTokens.bodyWords.map((tok) => (
                      <motion.span
                        key={tok.id}
                        initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
                        animate={{
                          x: [0, tok.dir * 44, -tok.dir * 22, 0],
                          y: [0, -24, 14, 34],
                          rotate: [0, tok.dir * 32, -tok.dir * 20, tok.dir * 52],
                          scale: [1, 0.85, 0.45, 0.15],
                          opacity: [1, 0.85, 0.4, 0],
                          color: ['#fff1f2', '#f472b6', '#fde047', '#fbbf24'],
                        }}
                        transition={{
                          duration: 1.3,
                          delay: tok.delay,
                          ease: 'easeInOut',
                        }}
                        className="inline-block font-script text-2xl sm:text-[27px]"
                        style={{ textShadow: '0 0 14px rgba(244, 114, 182, 0.6)' }}
                      >
                        {tok.text}
                      </motion.span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* PHASE 4: Top caption during Sky Lanterns ("to 2027, together") */}
        {(stage === 'demo2-lanterns' || stage === 'receiver-done') && (
          <motion.div
            key="lantern-caption"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.7, duration: 1.0 }}
            className="fixed top-[10%] sm:top-[12%] inset-x-0 text-center pointer-events-none px-4"
          >
            <p
              className="font-script text-3xl sm:text-5xl text-amber-100/95"
              style={{
                textShadow: '0 0 24px rgba(251, 191, 36, 0.7), 0 0 40px rgba(236, 72, 153, 0.45)',
              }}
            >
              to 2027, together
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
