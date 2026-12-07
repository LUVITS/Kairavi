import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Web Audio Microphone Blow Detector
 * - Only requests permission when user explicitly invokes startListening().
 * - Gracefully handles denied permissions, missing APIs, and iOS Safari quirks.
 * - Cleans up MediaStream tracks and AudioContext completely on stop or unmount.
 */
export function useMicrophone({ onBlowComplete } = {}) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'requesting' | 'listening' | 'denied' | 'unsupported' | 'blown'
  const [intensity, setIntensity] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  const streamRef = useRef(null);
  const ctxRef = useRef(null);
  const rafRef = useRef(null);
  const blowProgressRef = useRef(0);
  const onBlowCompleteRef = useRef(onBlowComplete);

  useEffect(() => {
    onBlowCompleteRef.current = onBlowComplete;
  }, [onBlowComplete]);

  const isSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) &&
    typeof window !== 'undefined' &&
    Boolean(window.AudioContext || window.webkitAudioContext);

  const cleanup = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (ctxRef.current) {
      if (ctxRef.current.state !== 'closed') {
        ctxRef.current.close().catch(() => {});
      }
      ctxRef.current = null;
    }
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stopListening = useCallback(() => {
    cleanup();
    setIntensity(0);
    setStatus((prev) => (prev === 'blown' ? 'blown' : 'idle'));
  }, [cleanup]);

  const startListening = useCallback(async () => {
    if (!isSupported) {
      setStatus('unsupported');
      setErrorMessage('Microphone blow detection is unavailable on this browser.');
      return false;
    }

    cleanup();
    blowProgressRef.current = 0;
    setErrorMessage('');
    setStatus('requesting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.72;
      source.connect(analyser);

      const freqData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);

      setStatus('listening');
      let baselineRms = 0;
      let sampleFrames = 0;
      const startTime = performance.now();

      const loop = () => {
        if (!streamRef.current || !ctxRef.current) return;

        analyser.getByteFrequencyData(freqData);
        analyser.getByteTimeDomainData(timeData);

        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const v = (timeData[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / timeData.length);

        // Air rush / blowing energy concentrates strongly in low-to-mid broadband noise
        let lowMidSum = 0;
        const binCount = Math.min(44, freqData.length);
        for (let i = 1; i < binCount; i++) {
          lowMidSum += freqData[i];
        }
        const lowMidAvg = lowMidSum / (binCount - 1) / 255;

        const elapsed = performance.now() - startTime;
        if (elapsed < 380) {
          sampleFrames += 1;
          baselineRms =
            baselineRms + (rms - baselineRms) / sampleFrames;
        }

        const effectiveSignal = Math.max(0, rms - baselineRms * 1.15) * 2.1 + lowMidAvg * 0.75;
        const normalized = Math.min(1, Math.max(0, (effectiveSignal - 0.14) / 0.45));
        setIntensity(normalized);

        if (normalized > 0.24) {
          blowProgressRef.current += normalized * 0.085;
        } else {
          blowProgressRef.current = Math.max(0, blowProgressRef.current - 0.025);
        }

        if (blowProgressRef.current >= 1) {
          setStatus('blown');
          setIntensity(0);
          cleanup();
          onBlowCompleteRef.current?.();
          return;
        }

        rafRef.current = requestAnimationFrame(loop);
      };

      rafRef.current = requestAnimationFrame(loop);
      return true;
    } catch (err) {
      cleanup();
      setStatus('denied');
      setErrorMessage(
        err?.name === 'NotAllowedError'
          ? 'Microphone permission was declined — tap or swipe the candles instead!'
          : 'Could not access microphone — tap or swipe the candles below!'
      );
      return false;
    }
  }, [cleanup, isSupported]);

  return {
    status,
    intensity,
    errorMessage,
    isSupported,
    startListening,
    stopListening,
    resetMicState: () => {
      cleanup();
      blowProgressRef.current = 0;
      setIntensity(0);
      setStatus('idle');
    },
  };
}
