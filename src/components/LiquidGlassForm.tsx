import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ImagePlus, Sparkles, User, MessageSquareHeart, RefreshCw } from 'lucide-react';
import { compressImage } from '../utils/imageCompress';

export interface FormSubmitPayload {
  name: string;
  message: string;
  photoPreviewUrl: string;
  photoBlob: Blob;
  photoExt: string;
  mimeType: string;
}

interface LiquidGlassFormProps {
  onSubmit: (payload: FormSubmitPayload) => void;
}

export const LiquidGlassForm: React.FC<LiquidGlassFormProps> = ({ onSubmit }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [compressedData, setCompressedData] = useState<{
    blob: Blob;
    ext: string;
    mimeType: string;
  } | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid photo (JPG, PNG, or WebP).');
      return;
    }

    setError('');
    setIsCompressing(true);
    try {
      const result = await compressImage(file);
      setPhotoPreviewUrl(result.dataUrl);
      setCompressedData({
        blob: result.blob,
        ext: result.ext,
        mimeType: result.mimeType,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoPreviewUrl || !compressedData) {
      setError('Please upload a photo first.');
      return;
    }
    if (!name.trim()) {
      setError('Please enter a name for the letter cover.');
      return;
    }
    if (!message.trim()) {
      setError('Please enter your New Year 2027 message.');
      return;
    }

    setError('');
    onSubmit({
      name: name.trim(),
      message: message.trim(),
      photoPreviewUrl,
      photoBlob: compressedData.blob,
      photoExt: compressedData.ext,
      mimeType: compressedData.mimeType,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.88, y: 20, filter: 'blur(8px)' }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-30 flex items-center justify-center px-3.5 py-4 pointer-events-none"
    >
      <div className="pointer-events-auto relative w-full max-w-[420px] max-h-[86dvh] overflow-y-auto letter-scroll rounded-[28px] p-5 sm:p-6 liquid-glass">
        {/* Specular liquid highlight orbs inside glass */}
        <div className="pointer-events-none absolute -top-20 -left-16 w-44 h-44 rounded-full bg-amber-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-16 w-48 h-48 rounded-full bg-pink-500/20 blur-3xl" />

        {/* Header */}
        <div className="relative text-center mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full liquid-glass-pill text-[11px] font-medium tracking-wider uppercase text-amber-200 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            New Year 2027 Surprise
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Create Your Wish
          </h1>
          <p className="text-xs sm:text-sm text-white/65 mt-0.5">
            Light up the sky with fireworks, a letter & sky lanterns
          </p>
        </div>

        <form onSubmit={handleSubmit} className="relative space-y-3.5">
          {/* 1. Upload Photo */}
          <div>
            <label className="block text-xs font-semibold text-white/85 mb-1.5">
              1. Upload a Photo
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-2xl p-2.5 liquid-input flex items-center gap-3 text-left group hover:border-amber-300/45 transition-colors"
            >
              {photoPreviewUrl ? (
                <>
                  <img
                    src={photoPreviewUrl}
                    alt="Uploaded preview"
                    className="w-14 h-14 rounded-xl object-cover border border-white/30 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-emerald-300 truncate">
                      Photo ready!
                    </p>
                    <p className="text-[11px] text-white/60 flex items-center gap-1 mt-0.5">
                      <RefreshCw className="w-3 h-3" /> Tap to change photo
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0 group-hover:bg-white/15 transition-colors">
                    <ImagePlus className="w-5 h-5 text-amber-300" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs sm:text-sm font-medium text-white/90">
                      {isCompressing ? 'Optimizing photo...' : 'Tap to choose a photo'}
                    </p>
                    <p className="text-[11px] text-white/55">
                      Appears inside the letter & sky lantern
                    </p>
                  </div>
                </>
              )}
            </button>
          </div>

          {/* 2. Enter Name for Cover Letter */}
          <div>
            <label htmlFor="cover-name" className="block text-xs font-semibold text-white/85 mb-1.5">
              2. Enter Name for Cover Letter
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="cover-name"
                type="text"
                maxLength={32}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Priya, Bestie, Amma..."
                className="w-full rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-white/40 liquid-input"
              />
            </div>
          </div>

          {/* 3. Enter Message */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="wish-message" className="text-xs font-semibold text-white/85">
                3. Enter a Message
              </label>
              <span className="text-[11px] text-white/45">{message.length}/260</span>
            </div>
            <div className="relative">
              <MessageSquareHeart className="w-4 h-4 text-white/45 absolute left-3.5 top-3 pointer-events-none" />
              <textarea
                id="wish-message"
                rows={3}
                maxLength={260}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write something heartfelt for 2027..."
                className="w-full rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-white/40 liquid-input resize-none"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-400/30 rounded-xl px-3 py-2 text-center">
              {error}
            </p>
          )}

          {/* Create Button */}
          <button
            type="submit"
            disabled={isCompressing}
            className="w-full py-3 rounded-2xl font-semibold text-sm sm:text-base text-slate-950 liquid-btn flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <span className="pointer-events-none absolute inset-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent -skew-x-12 animate-shimmer" />
            <Sparkles className="w-4 h-4" />
            Create Surprise
          </button>
        </form>
      </div>
    </motion.div>
  );
};
