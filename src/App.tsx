import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, RotateCcw, Sparkles } from 'lucide-react';
import type { AppStage } from './types/wish';
import {
  createCitySceneData,
  drawNightSkyAndCity,
  drawStandbyCracker,
} from './canvas/cityRenderer';
import { Demo1Engine } from './canvas/demo1Engine';
import { Demo2CanvasEngine } from './canvas/demo2Canvas';
import { LiquidGlassForm, type FormSubmitPayload } from './components/LiquidGlassForm';
import { CrackerHandPrompt } from './components/CrackerHandPrompt';
import { Demo2LetterOverlay } from './components/Demo2LetterOverlay';
import { ShareLinkModal } from './components/ShareLinkModal';
import { fetchWishById, saveWishToSupabase } from './lib/supabase';
import { soundEngine } from './utils/soundEngine';

function extractWishIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const queryId = params.get('w');
  if (queryId) return queryId.trim();

  const match = window.location.pathname.match(/^\/w\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export function App() {
  const wishId = useMemo(() => extractWishIdFromUrl(), []);
  const isReceiver = Boolean(wishId);

  const [stage, setStage] = useState<AppStage>(isReceiver ? 'ready-to-light' : 'form');
  const [muted, setMuted] = useState(false);

  // Wish payload state (used by both Creator & Receiver)
  const [wishName, setWishName] = useState('');
  const [wishMessage, setWishMessage] = useState('');
  const [wishPhotoUrl, setWishPhotoUrl] = useState('');
  const [pendingBlob, setPendingBlob] = useState<{
    blob: Blob;
    ext: string;
    mimeType: string;
  } | null>(null);

  // Receiver loading/error state
  const [loadingWish, setLoadingWish] = useState(isReceiver);
  const [loadError, setLoadError] = useState('');

  // Share link generation state
  const [shareUrl, setShareUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [shareError, setShareError] = useState('');

  // Responsive viewport dimensions for canvas + hand alignment
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 390,
    height: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<AppStage>(stage);
  stageRef.current = stage;

  const citySceneRef = useRef(createCitySceneData());
  const demo1Ref = useRef(new Demo1Engine());
  const demo2Ref = useRef(new Demo2CanvasEngine());

  // Fetch shared wish if opened via /w/:id or ?w=:id
  useEffect(() => {
    if (!wishId) return;
    let cancelled = false;

    setLoadingWish(true);
    fetchWishById(wishId)
      .then((wish) => {
        if (cancelled) return;
        if (!wish) {
          setLoadError('This New Year 2027 surprise link was not found or has expired.');
        } else {
          setWishName(wish.name);
          setWishMessage(wish.message);
          setWishPhotoUrl(wish.photoUrl);
          demo2Ref.current.setPhotoUrl(wish.photoUrl);
          demo2Ref.current.setMessagePreview(wish.message);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Could not load this surprise right now. Please try refreshing.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingWish(false);
      });

    return () => {
      cancelled = true;
    };
  }, [wishId]);

  // Keep Demo2 canvas photo & woven message preloaded
  useEffect(() => {
    if (wishPhotoUrl) {
      demo2Ref.current.setPhotoUrl(wishPhotoUrl);
    }
    if (wishMessage) {
      demo2Ref.current.setMessagePreview(wishMessage);
    }
  }, [wishPhotoUrl, wishMessage]);

  // Handle viewport resize cleanly (mobile orientation changes + desktop)
  useEffect(() => {
    const updateSize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setViewport({ width: w, height: h });
      demo1Ref.current.resize(w, h);
      demo2Ref.current.resize(w, h);
    };

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Main 60fps Canvas Loop (City + Cracker + Demo 1 + Demo 2 Sky Lanterns)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const currentStage = stageRef.current;

      const skyGlow =
        currentStage === 'demo1' ? demo1Ref.current.getSkyGlow() : undefined;
      const clockSecondsToMidnight =
        currentStage === 'form' || currentStage === 'ready-to-light'
          ? 3
          : currentStage === 'demo1'
          ? demo1Ref.current.getClockSecondsToMidnight()
          : 0;

      const horizonY = drawNightSkyAndCity(
        ctx,
        w,
        h,
        timeSec,
        citySceneRef.current,
        skyGlow,
        clockSecondsToMidnight
      );

      // Show standby cracker during form & ready-to-light stages
      if (currentStage === 'form' || currentStage === 'ready-to-light') {
        drawStandbyCracker(ctx, w, h, timeSec, -1);
      }

      // Demo 1 Firework Show
      if (currentStage === 'demo1') {
        demo1Ref.current.updateAndDraw(ctx, dt, horizonY, timeSec);
        if (demo1Ref.current.isDone()) {
          setStage('demo2-envelope');
        }
      }

      // Demo 2 Swirls, Background Fireworks & Sky Lanterns
      if (
        currentStage === 'demo2-envelope' ||
        currentStage === 'demo2-letter' ||
        currentStage === 'demo2-morph' ||
        currentStage === 'demo2-lanterns' ||
        currentStage === 'share' ||
        currentStage === 'receiver-done'
      ) {
        demo2Ref.current.updateAndDraw(ctx, currentStage, dt, timeSec);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  // Advance from morph vortex into full Sky Lanterns field
  useEffect(() => {
    if (stage !== 'demo2-morph') return;
    const timer = setTimeout(() => {
      setStage('demo2-lanterns');
    }, 1850);
    return () => clearTimeout(timer);
  }, [stage]);

  // Auto-advance from floating sky lanterns to Share / Receiver Done
  useEffect(() => {
    if (stage !== 'demo2-lanterns') return;
    const timer = setTimeout(() => {
      setStage(isReceiver ? 'receiver-done' : 'share');
    }, 5200);
    return () => clearTimeout(timer);
  }, [stage, isReceiver]);

  const handleFormSubmit = (payload: FormSubmitPayload) => {
    setWishName(payload.name);
    setWishMessage(payload.message);
    setWishPhotoUrl(payload.photoPreviewUrl);
    setPendingBlob({
      blob: payload.photoBlob,
      ext: payload.photoExt,
      mimeType: payload.mimeType,
    });
    setShareUrl('');
    setShareError('');
    demo2Ref.current.setPhotoUrl(payload.photoPreviewUrl);
    setStage('ready-to-light');
  };

  const handleIgniteCracker = () => {
    soundEngine.unlock();
    demo1Ref.current.reset(viewport.width, viewport.height);
    demo2Ref.current.reset(viewport.width, viewport.height);
    setStage('demo1');
  };

  const handleEnvelopeDone = useCallback(() => {
    setStage('demo2-letter');
  }, []);

  const handleLetterDone = useCallback(() => {
    setStage('demo2-morph');
  }, []);

  const handleGenerateLink = async () => {
    if (!pendingBlob) return;
    setIsGenerating(true);
    setShareError('');
    try {
      const result = await saveWishToSupabase({
        name: wishName,
        message: wishMessage,
        photoBlob: pendingBlob.blob,
        photoExt: pendingBlob.ext,
        mimeType: pendingBlob.mimeType,
      });
      setShareUrl(result.shareUrl);
    } catch (err) {
      setShareError(
        err instanceof Error ? err.message : 'Failed to generate link. Check Supabase config.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleReplay = () => {
    demo1Ref.current.reset(viewport.width, viewport.height);
    demo2Ref.current.reset(viewport.width, viewport.height);
    setStage('ready-to-light');
  };

  const handleCreateAnother = () => {
    if (isReceiver) {
      window.location.href = '/';
      return;
    }
    setShareUrl('');
    setShareError('');
    setStage('form');
  };

  const handleToggleSound = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#020510] select-none">
      {/* Main Full-Screen City, Fireworks & Sky Lanterns Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 w-full h-full block"
      />

      {/* Top-Right Liquid Glass Sound Toggle */}
      <button
        type="button"
        onClick={handleToggleSound}
        aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        className="fixed top-4 right-4 z-40 w-10 h-10 rounded-full liquid-glass-pill flex items-center justify-center text-white/85 hover:text-white transition-colors"
      >
        {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>

      {/* Receiver Loading State */}
      {isReceiver && loadingWish && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#020510]/65 backdrop-blur-md px-4">
          <div className="liquid-glass rounded-3xl px-6 py-5 text-center max-w-xs">
            <div className="w-8 h-8 mx-auto mb-3 rounded-full border-2 border-amber-300 border-t-transparent animate-spin" />
            <p className="text-sm font-medium text-amber-100">
              Preparing your 2027 surprise...
            </p>
          </div>
        </div>
      )}

      {/* Receiver Invalid / Error State */}
      {isReceiver && !loadingWish && loadError && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#020510]/75 backdrop-blur-md px-4">
          <div className="liquid-glass rounded-3xl p-6 text-center max-w-sm">
            <p className="text-sm text-rose-200 mb-4">{loadError}</p>
            <a
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-950 liquid-btn"
            >
              <Sparkles className="w-4 h-4" />
              Create Your Own 2027 Wish
            </a>
          </div>
        </div>
      )}

      {/* STAGE: User 1 Input Form */}
      <AnimatePresence>
        {stage === 'form' && !isReceiver && (
          <LiquidGlassForm onSubmit={handleFormSubmit} />
        )}
      </AnimatePresence>

      {/* STAGE: Ready to Light the Cracker (Both User 1 Preview & User 2 Surprise!) */}
      <AnimatePresence>
        {stage === 'ready-to-light' && !loadingWish && !loadError && (
          <CrackerHandPrompt
            viewportWidth={viewport.width}
            viewportHeight={viewport.height}
            isReceiver={isReceiver}
            recipientName={wishName}
            onIgnite={handleIgniteCracker}
          />
        )}
      </AnimatePresence>

      {/* STAGE: Demo 2 Pink Wireframe Envelope -> Opened Letter -> Sky Lantern Caption */}
      <Demo2LetterOverlay
        stage={stage}
        name={wishName}
        message={wishMessage}
        photoUrl={wishPhotoUrl}
        onEnvelopeDone={handleEnvelopeDone}
        onLetterDone={handleLetterDone}
      />

      {/* STAGE: User 1 Share & Generate Link Card */}
      <AnimatePresence>
        {stage === 'share' && !isReceiver && (
          <ShareLinkModal
            shareUrl={shareUrl}
            isGenerating={isGenerating}
            error={shareError}
            onGenerateLink={handleGenerateLink}
            onReplay={handleReplay}
            onCreateAnother={handleCreateAnother}
          />
        )}
      </AnimatePresence>

      {/* STAGE: User 2 Done Actions (Replay or Create Own) */}
      <AnimatePresence>
        {stage === 'receiver-done' && isReceiver && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="fixed inset-x-0 bottom-6 z-30 flex items-center justify-center gap-3 px-4 pointer-events-none"
          >
            <button
              type="button"
              onClick={handleReplay}
              className="pointer-events-auto px-4 py-2.5 rounded-full liquid-glass-pill text-xs sm:text-sm font-medium text-white/90 hover:text-white flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Replay
            </button>
            <button
              type="button"
              onClick={handleCreateAnother}
              className="pointer-events-auto px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-slate-950 liquid-btn flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Create Your Own Wish
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
