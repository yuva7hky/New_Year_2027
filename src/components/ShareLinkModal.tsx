import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Link2, RotateCcw, Share2, Sparkles, AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../lib/supabase';

interface ShareLinkModalProps {
  shareUrl: string;
  isGenerating: boolean;
  error: string;
  onGenerateLink: () => void;
  onReplay: () => void;
  onCreateAnother: () => void;
}

export const ShareLinkModal: React.FC<ShareLinkModalProps> = ({
  shareUrl,
  isGenerating,
  error,
  onGenerateLink,
  onReplay,
  onCreateAnother,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleWhatsAppShare = () => {
    if (!shareUrl) return;
    const text = encodeURIComponent(
      `✨ I made a special New Year 2027 surprise for you! Tap the cracker to light it up 🎆🏮:\n${shareUrl}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.94 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 bottom-5 sm:bottom-8 z-30 flex justify-center px-3.5 pointer-events-none"
    >
      <div className="pointer-events-auto w-full max-w-[420px] rounded-[26px] p-5 liquid-glass">
        <div className="text-center mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-glass-pill text-[11px] font-semibold text-pink-200 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Ready to Surprise Them!
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white">
            {shareUrl ? 'Your Surprise Link is Ready' : 'Share This 2027 Wish'}
          </h2>
          <p className="text-xs text-white/65 mt-1">
            {shareUrl
              ? 'Anyone who opens this link starts by lighting the cracker!'
              : 'Generate a unique link to send via WhatsApp, Instagram, or DM.'}
          </p>
        </div>

        {!isSupabaseConfigured && !shareUrl && (
          <div className="mb-3 rounded-xl bg-amber-500/15 border border-amber-300/35 px-3 py-2.5 text-[11px] text-amber-100 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              Add <code className="font-mono text-amber-200">VITE_SUPABASE_URL</code> &{' '}
              <code className="font-mono text-amber-200">VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code className="font-mono text-amber-200">.env</code> to save & generate real shareable links.
            </span>
          </div>
        )}

        {error && (
          <p className="mb-3 text-xs text-rose-200 bg-rose-500/20 border border-rose-400/35 rounded-xl px-3 py-2 text-center">
            {error}
          </p>
        )}

        {!shareUrl ? (
          <button
            type="button"
            disabled={isGenerating}
            onClick={onGenerateLink}
            className="w-full py-3 rounded-2xl font-semibold text-sm sm:text-base text-slate-950 liquid-btn flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Link2 className="w-4 h-4" />
            {isGenerating ? 'Generating Link...' : 'Generate Shareable Link'}
          </button>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 rounded-xl p-2 liquid-input">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 bg-transparent text-xs sm:text-sm text-amber-100 focus:outline-none px-1.5 truncate"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold text-white flex items-center gap-1.5 shrink-0 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="w-full py-2.5 rounded-xl font-semibold text-sm text-slate-950 liquid-btn flex items-center justify-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              Share on WhatsApp
            </button>
          </div>
        )}

        <div className="mt-3 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReplay}
            className="px-3.5 py-2 rounded-xl liquid-glass-pill text-xs font-medium text-white/85 hover:text-white flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Replay
          </button>
          <button
            type="button"
            onClick={onCreateAnother}
            className="px-3.5 py-2 rounded-xl liquid-glass-pill text-xs font-medium text-white/85 hover:text-white transition-colors"
          >
            Create New Wish
          </button>
        </div>
      </div>
    </motion.div>
  );
};
