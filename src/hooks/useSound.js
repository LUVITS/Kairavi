import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../utils/audio';
import { birthdayConfig } from '../data/birthdayConfig';

const STORAGE_KEY = 'bday_sound_prefs_v1';

function readStoredPrefs() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeStoredPrefs(prefs) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage unavailability in private browsing
  }
}

export function useSound() {
  const stored = readStoredPrefs();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(stored?.isMuted ?? false);
  const [volume, setVolumeState] = useState(
    typeof stored?.volume === 'number' ? stored.volume : birthdayConfig.music.defaultVolume
  );
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    soundEngine.configure(birthdayConfig.music);
    soundEngine.setVolume(volume);
    soundEngine.setMuted(isMuted);
  }, []);

  useEffect(() => {
    writeStoredPrefs({ isMuted, volume });
  }, [isMuted, volume]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        soundEngine.pauseMusic(true);
        setIsPlaying(false);
      } else {
        soundEngine.resumeMusicIfDesired().then((playing) => {
          if (playing) setIsPlaying(true);
        });
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const unlockAndPlayMusic = useCallback(async () => {
    await soundEngine.unlock();
    setUnlocked(true);
    if (birthdayConfig.music.autoplayAfterGesture && !isMuted) {
      const ok = await soundEngine.startMusic();
      setIsPlaying(ok);
    }
  }, [isMuted]);

  const togglePlay = useCallback(async () => {
    await soundEngine.unlock();
    setUnlocked(true);
    if (soundEngine.musicPlaying) {
      soundEngine.pauseMusic(false);
      setIsPlaying(false);
    } else {
      if (isMuted) {
        soundEngine.setMuted(false);
        setIsMuted(false);
      }
      const ok = await soundEngine.startMusic();
      setIsPlaying(ok);
    }
  }, [isMuted]);

  const toggleMute = useCallback(async () => {
    await soundEngine.unlock();
    setUnlocked(true);
    const next = !isMuted;
    soundEngine.setMuted(next);
    setIsMuted(next);
    if (!next && soundEngine.musicDesired && !soundEngine.musicPlaying) {
      const ok = await soundEngine.startMusic();
      setIsPlaying(ok);
    }
  }, [isMuted]);

  const setVolume = useCallback((val) => {
    const clamped = Math.max(0, Math.min(1, Number(val)));
    soundEngine.setVolume(clamped);
    setVolumeState(clamped);
    if (clamped > 0 && isMuted) {
      setIsMuted(false);
    }
  }, [isMuted]);

  const playPop = useCallback((bias = 1) => soundEngine.playPop(bias), []);
  const playMagic = useCallback(() => soundEngine.playMagic(), []);
  const playSparkleTick = useCallback(() => soundEngine.playSparkleTick(), []);
  const playEnvelope = useCallback(() => soundEngine.playEnvelope(), []);
  const playGiftOpen = useCallback(() => soundEngine.playGiftOpen(), []);
  const playCandleBlow = useCallback(() => soundEngine.playCandleBlow(), []);
  const playFirework = useCallback(() => soundEngine.playFirework(), []);
  const playCelebration = useCallback(() => soundEngine.playCelebration(), []);

  return {
    isPlaying,
    isMuted,
    volume,
    unlocked,
    unlockAndPlayMusic,
    togglePlay,
    toggleMute,
    setVolume,
    playPop,
    playMagic,
    playSparkleTick,
    playEnvelope,
    playGiftOpen,
    playCandleBlow,
    playFirework,
    playCelebration,
  };
}
