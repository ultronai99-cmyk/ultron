"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const WAKE_REGEX = /\bhey[\s,]+ultron\b/i;

export interface UseUltronVoiceOptions {
  autoSpeak: boolean;
  wakeWordEnabled: boolean;
  voiceSpeed: number;
  speechLang?: "en-IN" | "hi-IN" | "mr-IN";
  onTranscript: (text: string) => void;
  onNotice?: (message: string, tone: "success" | "warning" | "error") => void;
}

function cleanForSpeech(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[*_`#>~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits completed sentences at punctuation followed by whitespace (avoiding
 * splitting inside decimals like 46.4K, ₹1.8L, or tickers like RELIANCE.NS).
 */
export function splitCompletedSentences(
  text: string,
  spokenUpToIndex: number
): { sentences: string[]; nextIndex: number } {
  const remaining = text.slice(spokenUpToIndex);
  const sentences: string[] = [];
  let lastEnd = 0;

  const terminatorRegex = /([!?।]+|\.(?=\s)|(?:\r?\n)+)/g;
  let match: RegExpExecArray | null;
  while ((match = terminatorRegex.exec(remaining)) !== null) {
    const endPos = match.index + match[0].length;
    const candidate = remaining.slice(lastEnd, endPos).trim();
    if (candidate.length >= 18) {
      sentences.push(candidate);
      lastEnd = endPos;
    }
  }

  return {
    sentences,
    nextIndex: spokenUpToIndex + lastEnd,
  };
}

interface QueuedSpeech {
  text: string;
  force: boolean;
}

export function useUltronVoice({
  autoSpeak,
  wakeWordEnabled,
  voiceSpeed,
  speechLang = "en-IN",
  onTranscript,
  onNotice,
}: UseUltronVoiceOptions) {
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isWakeListening, setIsWakeListening] = useState(false);
  const [isRecordingFallback, setIsRecordingFallback] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [micLevel, setMicLevel] = useState(0);
  const [ttsLevel, setTtsLevel] = useState(0);

  const onTranscriptRef = useRef(onTranscript);
  const onNoticeRef = useRef(onNotice);
  const autoSpeakRef = useRef(autoSpeak);
  const voiceSpeedRef = useRef(voiceSpeed);
  const wakeEnabledRef = useRef(wakeWordEnabled);
  const speechLangRef = useRef(speechLang);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
    onNoticeRef.current = onNotice;
    autoSpeakRef.current = autoSpeak;
    voiceSpeedRef.current = voiceSpeed;
    wakeEnabledRef.current = wakeWordEnabled;
    speechLangRef.current = speechLang;
  }, [autoSpeak, onNotice, onTranscript, speechLang, voiceSpeed, wakeWordEnabled]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setSpeechSupported(Boolean(getSpeechRecognitionCtor()));
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  // AudioContext + TTS queue refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const speechQueueRef = useRef<QueuedSpeech[]>([]);
  const processingTtsRef = useRef(false);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const activeHtmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsRafRef = useRef<number | null>(null);
  const ttsSimTimerRef = useRef<number | null>(null);
  const ttsNoticeShownRef = useRef(false);

  // Mic & Recognition refs
  const activeRecRef = useRef<SpeechRecognitionLike | null>(null);
  const wakeRecRef = useRef<SpeechRecognitionLike | null>(null);
  const wakeArmedCommandRef = useRef(false);
  const isListeningRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (Ctx) {
        audioCtxRef.current = new Ctx();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      void audioCtxRef.current.resume().catch(() => undefined);
    }
    return audioCtxRef.current;
  }, []);

  /**
   * Call synchronously inside click/submit handlers so Web Audio stays unlocked
   * after async /api/chat network requests.
   */
  const unlockAudio = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore if context cannot play silent prime yet
    }
  }, [ensureAudioContext]);

  const stopMicMeter = useCallback(() => {
    if (micRafRef.current !== null) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setMicLevel(0);
  }, []);

  const startMicMeter = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = ensureAudioContext();
      if (!ctx) return;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!micStreamRef.current) return;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setMicLevel(Math.min(1, Number((rms * 4.2).toFixed(2))));
        micRafRef.current = requestAnimationFrame(tick);
      };
      micRafRef.current = requestAnimationFrame(tick);
    } catch {
      // Permission denied or unavailable; orb still shows listening glow
    }
  }, [ensureAudioContext]);

  const stopSpeech = useCallback(() => {
    speechQueueRef.current = [];
    processingTtsRef.current = false;
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.stop();
      } catch {
        // already stopped
      }
      activeSourceRef.current = null;
    }
    if (activeHtmlAudioRef.current) {
      try {
        activeHtmlAudioRef.current.pause();
        activeHtmlAudioRef.current.src = "";
      } catch {
        // ignore
      }
      activeHtmlAudioRef.current = null;
    }
    if (ttsRafRef.current !== null) {
      cancelAnimationFrame(ttsRafRef.current);
      ttsRafRef.current = null;
    }
    if (ttsSimTimerRef.current !== null) {
      window.clearInterval(ttsSimTimerRef.current);
      ttsSimTimerRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setTtsLevel(0);
  }, []);

  const speakWithBrowserFallback = useCallback(
    (text: string, speed: number): Promise<void> => {
      return new Promise((resolve) => {
        if (typeof window === "undefined" || !("speechSynthesis" in window)) {
          resolve();
          return;
        }

        let settled = false;
        let safetyTimer: number | null = null;

        const cleanup = () => {
          if (settled) return;
          settled = true;
          if (safetyTimer !== null) {
            window.clearTimeout(safetyTimer);
            safetyTimer = null;
          }
          if (ttsSimTimerRef.current !== null) {
            window.clearInterval(ttsSimTimerRef.current);
            ttsSimTimerRef.current = null;
          }
          setTtsLevel(0);
          resolve();
        };

        const startSim = () => {
          if (ttsSimTimerRef.current !== null) {
            window.clearInterval(ttsSimTimerRef.current);
          }
          ttsSimTimerRef.current = window.setInterval(() => {
            setTtsLevel(Number((0.24 + Math.random() * 0.66).toFixed(2)));
          }, 95);
        };

        try {
          window.speechSynthesis.resume();
          const utter = new SpeechSynthesisUtterance(text);
          const voices = window.speechSynthesis.getVoices();
          const targetLang = speechLangRef.current.toLowerCase();
          const preferred =
            voices.find((v) => v.lang.toLowerCase().startsWith(targetLang)) ??
            voices.find((v) => v.lang.toLowerCase().startsWith("mr-in")) ??
            voices.find((v) => v.lang.toLowerCase().startsWith("hi-in")) ??
            voices.find((v) => v.lang.toLowerCase().startsWith("en-in")) ??
            voices.find((v) => v.lang.toLowerCase().startsWith("en")) ??
            voices[0];
          if (preferred) {
            utter.voice = preferred;
            utter.lang = preferred.lang;
          } else {
            utter.lang = speechLangRef.current;
          }
          utter.rate = Math.max(0.7, Math.min(1.4, speed));
          utter.onstart = startSim;
          utter.onend = cleanup;
          utter.onerror = cleanup;

          // Guard against Chrome speechSynthesis hanging without firing onend
          safetyTimer = window.setTimeout(
            cleanup,
            Math.max(4500, text.length * 95)
          );

          startSim();
          window.speechSynthesis.speak(utter);
        } catch {
          cleanup();
        }
      });
    },
    []
  );

  const playBlobWithHtmlAudio = useCallback(
    (blob: Blob, speed: number): Promise<boolean> => {
      return new Promise((resolve) => {
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.playbackRate = Math.max(0.7, Math.min(1.4, speed));
        activeHtmlAudioRef.current = audio;

        if (ttsSimTimerRef.current !== null) {
          window.clearInterval(ttsSimTimerRef.current);
        }
        ttsSimTimerRef.current = window.setInterval(() => {
          setTtsLevel(Number((0.26 + Math.random() * 0.64).toFixed(2)));
        }, 90);

        const done = (ok: boolean) => {
          if (ttsSimTimerRef.current !== null) {
            window.clearInterval(ttsSimTimerRef.current);
            ttsSimTimerRef.current = null;
          }
          activeHtmlAudioRef.current = null;
          URL.revokeObjectURL(url);
          setTtsLevel(0);
          resolve(ok);
        };

        audio.onended = () => done(true);
        audio.onerror = () => done(false);
        audio.play().catch(() => done(false));
      });
    },
    []
  );

  const playTtsSentence = useCallback(
    async (sentence: string): Promise<void> => {
      const clean = sentence.trim();
      if (!clean) return;
      const speed = voiceSpeedRef.current;

      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean, speed }),
        });

        const notice = res.headers.get("X-Ultron-Voice-Notice");
        if (notice && !ttsNoticeShownRef.current) {
          ttsNoticeShownRef.current = true;
          onNoticeRef.current?.(notice, "warning");
        }

        const contentType = res.headers.get("content-type") || "";
        if (res.ok && contentType.includes("audio")) {
          const arrayBuf = await res.arrayBuffer();
          const ctx = ensureAudioContext();
          if (ctx) {
            if (ctx.state === "suspended") {
              await ctx.resume().catch(() => undefined);
            }
            if (ctx.state === "running") {
              try {
                const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
                await new Promise<void>((resolve) => {
                  const source = ctx.createBufferSource();
                  const analyser = ctx.createAnalyser();
                  analyser.fftSize = 256;
                  source.buffer = decoded;
                  source.connect(analyser);
                  analyser.connect(ctx.destination);
                  activeSourceRef.current = source;

                  const freqData = new Uint8Array(analyser.frequencyBinCount);
                  const meterTick = () => {
                    if (activeSourceRef.current !== source) return;
                    analyser.getByteTimeDomainData(freqData);
                    let sum = 0;
                    for (let i = 0; i < freqData.length; i++) {
                      const v = (freqData[i] - 128) / 128;
                      sum += v * v;
                    }
                    const rms = Math.sqrt(sum / freqData.length);
                    setTtsLevel(Math.min(1, Number((rms * 4.5).toFixed(2))));
                    ttsRafRef.current = requestAnimationFrame(meterTick);
                  };

                  source.onended = () => {
                    if (ttsRafRef.current !== null) {
                      cancelAnimationFrame(ttsRafRef.current);
                      ttsRafRef.current = null;
                    }
                    activeSourceRef.current = null;
                    setTtsLevel(0);
                    resolve();
                  };

                  ttsRafRef.current = requestAnimationFrame(meterTick);
                  source.start(0);
                });
                return;
              } catch {
                // Fall through to HTMLAudioElement if decode fails
              }
            }
          }

          const htmlPlayed = await playBlobWithHtmlAudio(
            new Blob([arrayBuf], { type: contentType }),
            speed
          );
          if (htmlPlayed) return;
        }

        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          if (errJson.error && !ttsNoticeShownRef.current) {
            ttsNoticeShownRef.current = true;
            onNoticeRef.current?.(errJson.error, "warning");
          }
        }
      } catch {
        // Network error — fall back gracefully to browser speech
      }

      await speakWithBrowserFallback(clean, speed);
    },
    [ensureAudioContext, playBlobWithHtmlAudio, speakWithBrowserFallback]
  );

  const drainSpeechQueue = useCallback(async () => {
    if (processingTtsRef.current) return;
    processingTtsRef.current = true;
    setIsSpeaking(true);

    try {
      while (speechQueueRef.current.length > 0) {
        const next = speechQueueRef.current.shift();
        if (!next) continue;
        if (!next.force && !autoSpeakRef.current) continue;
        await playTtsSentence(next.text);
      }
    } finally {
      processingTtsRef.current = false;
      setIsSpeaking(false);
      setTtsLevel(0);
    }
  }, [playTtsSentence]);

  const enqueueSpeech = useCallback(
    (text: string, force: boolean = false) => {
      if (!force && !autoSpeakRef.current) return;
      const clean = cleanForSpeech(text);
      if (!clean) return;
      ensureAudioContext();
      speechQueueRef.current.push({ text: clean, force });
      void drainSpeechQueue();
    },
    [drainSpeechQueue, ensureAudioContext]
  );

  useEffect(() => {
    if (!autoSpeak) {
      const id = window.setTimeout(stopSpeech, 0);
      return () => window.clearTimeout(id);
    }
  }, [autoSpeak, stopSpeech]);

  const stopFallbackRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== "inactive") {
      rec.stop();
    }
    setIsRecordingFallback(false);
    setIsListening(false);
    stopMicMeter();
  }, [stopMicMeter]);

  const startFallbackRecording = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      onNoticeRef.current?.(
        "Voice input requires Chrome/Edge Web Speech or microphone access on HTTPS/localhost.",
        "warning"
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        stopMicMeter();
        setIsRecordingFallback(false);
        setIsListening(false);

        const form = new FormData();
        form.append("file", blob, "voice.webm");
        try {
          const res = await fetch("/api/stt", { method: "POST", body: form });
          const data = (await res.json()) as {
            mode?: string;
            text?: string;
            message?: string;
            error?: string;
          };
          if (data.text) {
            onTranscriptRef.current(data.text);
          } else {
            onNoticeRef.current?.(
              data.error ||
                data.message ||
                "No speech transcribed (add ELEVENLABS_API_KEY for STT fallback).",
              "warning"
            );
          }
        } catch {
          onNoticeRef.current?.("Failed to upload audio to /api/stt", "error");
        }
      };

      recorder.start();
      setIsRecordingFallback(true);
      setIsListening(true);
      onNoticeRef.current?.(
        "Recording audio fallback — tap Stop Listening when finished",
        "success"
      );
    } catch {
      onNoticeRef.current?.(
        "Microphone permission denied (requires HTTPS or localhost).",
        "error"
      );
    }
  }, [stopMicMeter]);

  const stopListening = useCallback(() => {
    if (isRecordingFallback) {
      stopFallbackRecording();
      return;
    }
    if (activeRecRef.current) {
      try {
        activeRecRef.current.stop();
      } catch {
        // ignore
      }
      activeRecRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript("");
    stopMicMeter();
  }, [isRecordingFallback, stopFallbackRecording, stopMicMeter]);

  const startListening = useCallback(() => {
    unlockAudio();
    if (isListeningRef.current) {
      stopListening();
      return;
    }

    stopSpeech();
    const hadWakeRec = Boolean(wakeRecRef.current);
    if (wakeRecRef.current) {
      try {
        wakeRecRef.current.abort();
      } catch {
        // ignore
      }
      wakeRecRef.current = null;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      void startFallbackRecording();
      return;
    }

    const launch = () => {
      const rec = new Ctor();
      rec.lang = speechLangRef.current;
      rec.continuous = false;
      rec.interimResults = true;
      activeRecRef.current = rec;

      let finalBuffer = "";

      rec.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const transcript = res[0]?.transcript ?? "";
          if (res.isFinal) {
            finalBuffer += ` ${transcript}`;
          } else {
            interim += transcript;
          }
        }
        setInterimTranscript((finalBuffer + " " + interim).trim());
      };

      rec.onerror = (ev) => {
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          onNoticeRef.current?.(
            "Mic blocked. Allow microphone permission (requires HTTPS or localhost).",
            "error"
          );
        } else if (ev.error !== "no-speech" && ev.error !== "aborted") {
          onNoticeRef.current?.(`Voice input error: ${ev.error}`, "warning");
        }
        setIsListening(false);
        stopMicMeter();
      };

      rec.onend = () => {
        activeRecRef.current = null;
        setIsListening(false);
        stopMicMeter();
        const spoken = finalBuffer.trim();
        setInterimTranscript("");
        if (spoken) {
          onTranscriptRef.current(spoken);
        }
      };

      try {
        rec.start();
        setIsListening(true);
        void startMicMeter();
      } catch {
        setIsListening(false);
      }
    };

    if (hadWakeRec) {
      window.setTimeout(launch, 120);
    } else {
      launch();
    }
  }, [
    startFallbackRecording,
    startMicMeter,
    stopListening,
    stopMicMeter,
    stopSpeech,
    unlockAudio,
  ]);

  // Continuous "Hey Ultron" wake word listener (ONLY when wakeWordEnabled is true)
  useEffect(() => {
    if (!wakeWordEnabled) {
      if (wakeRecRef.current) {
        try {
          wakeRecRef.current.abort();
        } catch {
          // ignore
        }
        wakeRecRef.current = null;
      }
      wakeArmedCommandRef.current = false;
      const id = window.setTimeout(() => setIsWakeListening(false), 0);
      return () => window.clearTimeout(id);
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      return;
    }

    let cancelled = false;

    const launchWakeLoop = () => {
      if (cancelled || !wakeEnabledRef.current) return;
      if (isListeningRef.current || isSpeakingRef.current) return;

      const rec = new Ctor();
      rec.lang = speechLangRef.current;
      rec.continuous = true;
      rec.interimResults = true;
      wakeRecRef.current = rec;

      rec.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = (res[0]?.transcript ?? "").trim();
          if (!text) continue;

          if (wakeArmedCommandRef.current) {
            setInterimTranscript(text);
            if (res.isFinal) {
              wakeArmedCommandRef.current = false;
              setInterimTranscript("");
              onTranscriptRef.current(text);
            }
            continue;
          }

          if (WAKE_REGEX.test(text)) {
            const afterWake = text.split(WAKE_REGEX).pop()?.trim() ?? "";
            if (res.isFinal && afterWake.length > 2) {
              setInterimTranscript("");
              onTranscriptRef.current(afterWake);
            } else if (res.isFinal || afterWake.length === 0) {
              wakeArmedCommandRef.current = true;
              onNoticeRef.current?.(
                "Hey Ultron detected — listening for your command",
                "success"
              );
            }
          }
        }
      };

      rec.onerror = (ev) => {
        if (ev.error === "not-allowed" || ev.error === "service-not-allowed") {
          cancelled = true;
          setIsWakeListening(false);
          onNoticeRef.current?.(
            "Wake word disabled: microphone access blocked.",
            "error"
          );
        }
      };

      rec.onend = () => {
        wakeRecRef.current = null;
        if (!cancelled && wakeEnabledRef.current && !isListeningRef.current) {
          window.setTimeout(launchWakeLoop, 350);
        } else {
          setIsWakeListening(false);
        }
      };

      try {
        rec.start();
        setIsWakeListening(true);
      } catch {
        setIsWakeListening(false);
      }
    };

    const startId = window.setTimeout(launchWakeLoop, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(startId);
      if (wakeRecRef.current) {
        try {
          wakeRecRef.current.abort();
        } catch {
          // ignore
        }
        wakeRecRef.current = null;
      }
    };
  }, [wakeWordEnabled, isListening, isSpeaking]);

  useEffect(() => {
    return () => {
      stopSpeech();
      stopMicMeter();
    };
  }, [stopMicMeter, stopSpeech]);

  return {
    speechSupported,
    isListening,
    isWakeListening,
    isRecordingFallback,
    isSpeaking,
    interimTranscript,
    micLevel,
    ttsLevel,
    unlockAudio,
    startListening,
    stopListening,
    startFallbackRecording,
    enqueueSpeech,
    stopSpeech,
  };
}
