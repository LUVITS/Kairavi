import { useCallback, useEffect, useRef, useState } from 'react';
import { useDeviceType } from './hooks/useDeviceType';
import { useSound } from './hooks/useSound';
import { transitionView } from './utils/animation';
import AmbientBackdrop from './components/AmbientBackdrop';
import MagicWandCursor from './components/MagicWandCursor';
import ProgressBar from './components/ProgressBar';
import MusicControls from './components/MusicControls';
import IntroAnimation from './components/IntroAnimation';
import BalloonWorld from './components/BalloonWorld';
import BirthdayCake from './components/BirthdayCake';
import BirthdayLetter from './components/BirthdayLetter';
import MemoryGallery from './components/MemoryGallery';
import DroneShow from './components/DroneShow';
import FinalCelebration from './components/FinalCelebration';

const CHAPTERS = [
  { id: 'intro', label: 'Opening', desc: 'Sealed envelope & animated wishes' },
  { id: 'balloons', label: 'Balloon Sky', desc: '7 luminous balloons with photos & starlight notes' },
  { id: 'cake', label: 'Make a Wish', desc: 'Blow out candles by mic, tap, or swipe' },
  { id: 'letter', label: 'Letter', desc: '3D envelope & unfolding birthday parchment' },
  { id: 'gallery', label: 'Memories', desc: '3D circular orbital showcase of 5 cherished photos' },
  { id: 'drone', label: 'Drone Show', desc: 'Roaming sky swarm forming 3D portrait' },
  { id: 'finale', label: 'Celebration', desc: 'Serene starlight closing & wishes' },
];

export default function App() {
  const device = useDeviceType();
  const sound = useSound();

  const [scene, setScene] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('scene');
    if (requested && CHAPTERS.some((c) => c.id === requested)) {
      return requested;
    }
    return 'intro';
  });
  const [wishToast, setWishToast] = useState('');
  const [wandBurst, setWandBurst] = useState(null);
  const [portalVeil, setPortalVeil] = useState(false);

  const stageRef = useRef(null);
  const toastTimerRef = useRef(null);
  const audioUnlockedRef = useRef(false);

  const isMobileOptimized = device.isMobileViewport || device.isCoarsePointer;

  const navigateTo = useCallback(
    (nextId) => {
      if (!device.prefersReducedMotion) {
        setPortalVeil(true);
        setTimeout(() => {
          transitionView(() => {
            setScene(nextId);
          });
          window.scrollTo({ top: 0, behavior: 'auto' });
          setTimeout(() => setPortalVeil(false), 180);
        }, 170);
      } else {
        setScene(nextId);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [device.prefersReducedMotion]
  );

  useEffect(() => {
    const el = stageRef.current;
    if (el) {
      el.focus({ preventScroll: true });
    }
  }, [scene]);

  const handleReplayFromStart = useCallback(() => {
    navigateTo(CHAPTERS[0].id);
  }, [navigateTo]);

  const handleFirstGestureAudio = useCallback(() => {
    if (audioUnlockedRef.current) return;
    audioUnlockedRef.current = true;
    sound.unlockAndPlayMusic();
  }, [sound]);

  const handleStarWish = useCallback(
    (wishText, coords) => {
      sound.playMagic();
      if (coords) {
        setWandBurst({ x: coords.x, y: coords.y, id: Date.now() });
      }
      setWishToast(wishText);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setWishToast(''), 4200);
    },
    [sound]
  );

  return (
    <div
      className={`app-shell ${
        isMobileOptimized ? 'mode-mobile' : 'mode-desktop'
      }`}
      onPointerDown={handleFirstGestureAudio}
    >
      <AmbientBackdrop
        isMobile={isMobileOptimized}
        reducedMotion={device.prefersReducedMotion}
        showMoon={scene === 'intro' || scene === 'finale' || scene === 'balloons'}
        enableShootingStars={scene !== 'drone'}
        hideForDrone={scene === 'drone'}
        onStarWish={handleStarWish}
      />

      <MagicWandCursor
        isMobile={isMobileOptimized}
        reducedMotion={device.prefersReducedMotion}
        burstSignal={wandBurst}
      />

      <div
        className={`portal-transition-veil ${portalVeil ? 'is-active' : ''}`}
        aria-hidden="true"
      />

      <header className="top-chrome">
        <ProgressBar
          chapters={CHAPTERS}
          currentId={scene}
        />

        <MusicControls
          isPlaying={sound.isPlaying}
          isMuted={sound.isMuted}
          volume={sound.volume}
          onTogglePlay={sound.togglePlay}
          onToggleMute={sound.toggleMute}
          onVolumeChange={sound.setVolume}
        />
      </header>

      <main
        ref={stageRef}
        tabIndex={-1}
        className={`scene-stage ${scene === 'drone' ? 'scene-stage--edge' : ''}`}
        style={{ outline: 'none' }}
      >
        {scene === 'intro' && (
          <IntroAnimation
            isMobile={isMobileOptimized}
            reducedMotion={device.prefersReducedMotion}
            onEnvelopeClickSound={() => {
              handleFirstGestureAudio();
              sound.playEnvelope();
            }}
            onComplete={() => navigateTo('balloons')}
          />
        )}

        {scene === 'balloons' && (
          <BalloonWorld
            isMobile={isMobileOptimized}
            reducedMotion={device.prefersReducedMotion}
            onPopSound={sound.playPop}
            onMagicSound={sound.playMagic}
            onGoldenSound={sound.playCelebration}
            onContinueNext={() => navigateTo('cake')}
          />
        )}

        {scene === 'cake' && (
          <BirthdayCake
            isMobile={isMobileOptimized}
            reducedMotion={device.prefersReducedMotion}
            onBlowSound={sound.playCandleBlow}
            onMagicSound={sound.playMagic}
            onContinueNext={() => navigateTo('letter')}
          />
        )}

        {scene === 'letter' && (
          <BirthdayLetter
            reducedMotion={device.prefersReducedMotion}
            onEnvelopeSound={sound.playEnvelope}
            onContinueNext={() => navigateTo('gallery')}
          />
        )}

        {scene === 'gallery' && (
          <MemoryGallery
            isMobile={isMobileOptimized}
            reducedMotion={device.prefersReducedMotion}
            onMagicSound={sound.playMagic}
            onContinueNext={() => navigateTo('drone')}
          />
        )}

        {scene === 'drone' && (
          <DroneShow
            isMobile={isMobileOptimized}
            reducedMotion={device.prefersReducedMotion}
            onContinueNext={() => navigateTo('finale')}
          />
        )}

        {scene === 'finale' && (
          <FinalCelebration
            isMobile={isMobileOptimized}
            reducedMotion={device.prefersReducedMotion}
            onFireworkSound={sound.playFirework}
            onCelebrationSound={sound.playCelebration}
            onReplay={handleReplayFromStart}
          />
        )}
      </main>

      {wishToast && (
        <div className="wish-toast anim-card-emerge" role="status" aria-live="polite">
          {wishToast}
        </div>
      )}
    </div>
  );
}
