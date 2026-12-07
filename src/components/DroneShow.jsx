import { useCallback, useEffect, useRef, useState } from 'react';
import { birthdayConfig } from '../data/birthdayConfig';
import {
  DRONE_TIMELINE,
  analyzePhotoAndBuildDrones,
  createSkylineCanvas,
  renderDroneShowFrame,
  updateFireworksState,
} from '../utils/droneEngine';
import { firecrackerAudio } from '../utils/firecrackerAudio';

function getPhaseLabel(t) {
  if (t < DRONE_TIMELINE.IGNITION_END) return 'Launch Grid Ignition...';
  if (t < DRONE_TIMELINE.ASCENT_END) return 'Ascending Into 3D Globe...';
  if (t < DRONE_TIMELINE.GLOBE_END) return '3D Fibonacci Sphere...';
  if (t < DRONE_TIMELINE.REVEAL_END) return 'Converging Into Portrait...';
  if (t < DRONE_TIMELINE.HOLD_END) return 'Portrait & Calligraphy · Tap Sky';
  if (t < DRONE_TIMELINE.TO_GLOBE_END) return 'Returning to 3D Globe...';
  if (t < DRONE_TIMELINE.DESCENT_END) return 'Descending to Launch Grid...';
  return 'Lights Fading Out...';
}

export default function DroneShow({
  isMobile = false,
  reducedMotion = false,
  onContinueNext,
}) {
  const { droneShow } = birthdayConfig;
  const photoSrc = droneShow.defaultPhoto || '/assets/photos/drone-portrait.png';
  const droneName = (droneShow.defaultName || birthdayConfig.recipientName || '').slice(0, 24);

  const [barHidden, setBarHidden] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState('Launch Grid Ignition...');

  const canvasRef = useRef(null);
  const sourceImgRef = useRef(null);
  const hasPlayedInitialStartRef = useRef(false);
  const showDataRef = useRef(null);
  const rebuildDronesRef = useRef(null);
  const skylineRef = useRef(null);
  const dimsRef = useRef({ W: 1280, H: 720, dpr: 1, horizon: 695 });
  const fireworksRef = useRef({
    rockets: [],
    sparks: [],
    flashes: [],
    nextRocketTimer: 0.6,
  });
  const clockRef = useRef({
    elapsedTotal: 0,
    lastTimestamp: 0,
    lastPhaseText: '',
  });
  const hideTimerRef = useRef(null);

  // Enable subtle ambient firecracker audio automatically while Drone Show is active
  useEffect(() => {
    firecrackerAudio.setEnabled(true);
    return () => {
      firecrackerAudio.setEnabled(false);
    };
  }, []);

  const rebuildDrones = useCallback(() => {
    const img = sourceImgRef.current;
    const { W, H, horizon } = dimsRef.current;
    if (!img || !W || !H) return;
    showDataRef.current = analyzePhotoAndBuildDrones(img, W, H, horizon, droneName, {
      analysisWidth: 480,
      topSafeOffset: H * 0.02,
      bottomSafeMargin: H * (W > H ? 0.175 : 0.14),
    });
  }, [droneName]);

  rebuildDronesRef.current = rebuildDrones;

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    const horizon = H * 0.965;

    dimsRef.current = { W, H, dpr, horizon };
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    skylineRef.current = createSkylineCanvas(W, H, dpr, horizon);
    if (sourceImgRef.current) {
      rebuildDrones();
    }
  }, [rebuildDrones]);

  const bumpUi = useCallback(() => {
    setBarHidden(false);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setBarHidden(true);
    }, 2800);
  }, []);

  const jumpToReveal = useCallback(() => {
    if (!showDataRef.current) return;
    const loopT = clockRef.current.elapsedTotal % DRONE_TIMELINE.LOOP_DURATION;
    if (loopT < DRONE_TIMELINE.GLOBE_END) {
      clockRef.current.elapsedTotal += DRONE_TIMELINE.GLOBE_END - loopT;
    }
    bumpUi();
  }, [bumpUi]);

  // Load curated portrait photoSrc
  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      sourceImgRef.current = img;
      rebuildDronesRef.current?.();
      if (!hasPlayedInitialStartRef.current) {
        hasPlayedInitialStartRef.current = true;
        clockRef.current.elapsedTotal = 0;
        clockRef.current.lastTimestamp = 0;
      }
    };
    img.src = photoSrc;
    return () => {
      cancelled = true;
    };
  }, [photoSrc]);

  // Resize, UI auto-hide & audio unlock
  useEffect(() => {
    resizeCanvas();
    bumpUi();

    const onResize = () => resizeCanvas();
    const onPointerActivity = () => bumpUi();
    const unlockAudio = () => {
      if (firecrackerAudio.enabled) {
        firecrackerAudio.init();
      }
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('mousemove', onPointerActivity, { passive: true });
    window.addEventListener('touchstart', onPointerActivity, { passive: true });
    window.addEventListener('pointerdown', unlockAudio, { passive: true });

    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mousemove', onPointerActivity);
      window.removeEventListener('touchstart', onPointerActivity);
      window.removeEventListener('pointerdown', unlockAudio);
    };
  }, [bumpUi, resizeCanvas]);

  // Main 60 FPS Animation Loop
  useEffect(() => {
    let rafId = 0;

    const tick = (timestamp) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const clock = clockRef.current;
        if (!clock.lastTimestamp) clock.lastTimestamp = timestamp;
        const dt = Math.min(0.05, (timestamp - clock.lastTimestamp) * 0.001);
        clock.lastTimestamp = timestamp;

        clock.elapsedTotal += dt;
        const loopT = clock.elapsedTotal % DRONE_TIMELINE.LOOP_DURATION;

        const { W, H, horizon } = dimsRef.current;
        updateFireworksState(
          fireworksRef.current,
          dt,
          loopT,
          W,
          H,
          horizon,
          showDataRef.current,
          {
            onLaunch: (xNorm, dur) => firecrackerAudio.playLaunch(xNorm, dur),
            onBurst: (xNorm, yNorm, isWillow) =>
              firecrackerAudio.playBurst(xNorm, yNorm, isWillow),
          }
        );

        renderDroneShowFrame(ctx, {
          W,
          H,
          horizon,
          skylineCanvas: skylineRef.current,
          showData: showDataRef.current,
          fireworks: fireworksRef.current,
          loopT,
          totalTime: clock.elapsedTotal,
          forceEyesOpen: false,
        });

        const nextLabel = getPhaseLabel(loopT);
        if (nextLabel !== clock.lastPhaseText) {
          clock.lastPhaseText = nextLabel;
          setPhaseLabel(nextLabel);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <section
      className="drone-show-scene"
      aria-labelledby="drone-heading"
    >
      <h1 id="drone-heading" className="visually-hidden">
        {droneShow.heading}
      </h1>

      <canvas
        ref={canvasRef}
        id="show-canvas"
        className="drone-canvas"
        role="img"
        aria-label="Choreographed night sky drone show transforming from launch grid and 3D Fibonacci globe into a high-definition colorful portrait"
        onClick={jumpToReveal}
      />

      {/* Live Screen-Reader Phase Telemetry (keeps the sky unobstructed) */}
      <span className="visually-hidden drone-hud-phase" aria-live="polite">
        {phaseLabel}
      </span>

      {/* Centered Bottom Finale Navigation Button */}
      {onContinueNext && (
        <div
          id="ui-bar"
          className={`drone-bar ${barHidden ? 'is-idle' : ''}`}
          role="navigation"
          aria-label="Drone show finale navigation"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="btn-primary drone-next-pill"
            onClick={onContinueNext}
          >
            {isMobile ? 'Enter Finale →' : `${droneShow.nextLabel} →`}
          </button>
        </div>
      )}
    </section>
  );
}
