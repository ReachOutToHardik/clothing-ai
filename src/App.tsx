import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { encode, decode, decodeAudioData } from './services/audioUtils';
import { Transcription } from './types';
import { Shell } from './components/layout/Shell';
import { VideoFeed } from './components/features/VideoFeed';
import { LandingOverlay } from './components/features/LandingOverlay';
import { ConsultationInterface } from './components/features/ConsultationInterface';

const FRAME_RATE = 1;
const JPEG_QUALITY = 0.6;
const MODEL_NAME = 'gemini-2.5-flash-native-audio-preview-12-2025';

const App: React.FC = () => {
  const [isCalling, setIsCalling] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<any>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const frameIntervalRef = useRef<number | null>(null);
  const currentStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);

  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const lastInteractionRef = useRef<number>(Date.now());
  const silenceIntervalRef = useRef<number | null>(null);

  const addTranscription = useCallback((text: string, isModel: boolean) => {
    setTranscriptions(prev => {
      const last = prev[prev.length - 1];
      if (last && last.isModel === isModel) {
        return [...prev.slice(0, -1), { ...last, text: last.text + text }];
      }
      return [...prev, { text, isModel, timestamp: Date.now() }];
    });
    lastInteractionRef.current = Date.now();
  }, []);

  const stopCall = useCallback(() => {
    setIsCalling(false);
    setIsConnecting(false);
    if (frameIntervalRef.current) {
      clearInterval(frameIntervalRef.current);
      frameIntervalRef.current = null;
    }
    if (silenceIntervalRef.current) {
      clearInterval(silenceIntervalRef.current);
      silenceIntervalRef.current = null;
    }
    if (sessionRef.current) {
      sessionRef.current.close();
      sessionRef.current = null;
    }
    sourcesRef.current.forEach(s => {
      try { s.stop(); } catch (e) { }
    });
    sourcesRef.current.clear();
    nextStartTimeRef.current = 0;

    if (currentStreamRef.current) {
      currentStreamRef.current.getTracks().forEach(t => t.stop());
      currentStreamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    if (inputAudioCtxRef.current?.state !== 'closed') {
      inputAudioCtxRef.current?.close();
    }
    if (outputAudioCtxRef.current?.state !== 'closed') {
      outputAudioCtxRef.current?.close();
    }
  }, []);

  useEffect(() => {
    return () => stopCall();
  }, [stopCall]);

  const toggleCamera = async () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);

    if (isCalling && currentStreamRef.current) {
      currentStreamRef.current.getVideoTracks().forEach(t => t.stop());

      try {
        const newStream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: nextMode,
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        });

        const videoTrack = newStream.getVideoTracks()[0];
        const sender = currentStreamRef.current.getVideoTracks()[0];
        if (sender) currentStreamRef.current.removeTrack(sender);
        currentStreamRef.current.addTrack(videoTrack);

        if (videoRef.current) {
          videoRef.current.srcObject = currentStreamRef.current;
        }
      } catch (err) {
        console.error("Failed to switch camera:", err);
        setError("Could not access the requested camera.");
      }
    }
  };

  const startCall = async () => {
    try {
      setError(null);
      setIsConnecting(true);

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      currentStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // @ts-ignore
      const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY || process.env.API_KEY || '' });

      const inCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      await inCtx.resume();
      await outCtx.resume();

      inputAudioCtxRef.current = inCtx;
      outputAudioCtxRef.current = outCtx;

      const sessionPromise = ai.live.connect({
        model: MODEL_NAME,
        callbacks: {
          onopen: () => {
            setIsConnecting(false);
            setIsCalling(true);

            const source = inCtx.createMediaStreamSource(stream);
            micSourceRef.current = source;
            const scriptProcessor = inCtx.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const pcmBlob = {
                data: encode(new Uint8Array(int16.buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              sessionPromise.then(session => {
                try {
                  session.sendRealtimeInput({ media: pcmBlob });
                } catch (err) { }
              });
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inCtx.destination);

            frameIntervalRef.current = window.setInterval(() => {
              if (videoRef.current && canvasRef.current && videoRef.current.readyState >= 2) {
                const ctx = canvasRef.current.getContext('2d');
                canvasRef.current.width = videoRef.current.videoWidth;
                canvasRef.current.height = videoRef.current.videoHeight;
                ctx?.drawImage(videoRef.current, 0, 0);

                canvasRef.current.toBlob(async (blob) => {
                  if (blob) {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      const base64Data = (reader.result as string).split(',')[1];
                      sessionPromise.then(session => {
                        try {
                          session.sendRealtimeInput({ media: { data: base64Data, mimeType: 'image/jpeg' } });
                        } catch (err) { }
                      });
                    };
                    reader.readAsDataURL(blob);
                  }
                }, 'image/jpeg', JPEG_QUALITY);
              }
            }, 1000 / FRAME_RATE);

            // Silence/Proactivity Detector
            silenceIntervalRef.current = window.setInterval(() => {
              const timeSinceLastInteraction = Date.now() - lastInteractionRef.current;
              if (timeSinceLastInteraction > 8000 && !isAiThinking) { // 8 seconds of silence
                // Gently nudge the model to look at the stream
                sessionPromise.then(session => {
                  try {
                    // We send a text prompt to trigger an observation without the user speaking
                    session.sendRealtimeInput({
                      text: "The user is quiet. Gently check in. Ask a question about their outfit, plans, or how they're feeling. Be warm and casual, like 'You went quiet on me, what's thinking?' or 'Show me those accessories'."
                    });
                    lastInteractionRef.current = Date.now(); // Reset timer to avoid spam
                  } catch (e) { }
                });
              }
            }, 2000);

          },
          onmessage: async (message: LiveServerMessage) => {
            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData) {
              setIsAiThinking(true);
              const currentOutCtx = outputAudioCtxRef.current;
              if (currentOutCtx) {
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, currentOutCtx.currentTime);
                const buffer = await decodeAudioData(decode(audioData), currentOutCtx, 24000, 1);
                const source = currentOutCtx.createBufferSource();
                source.buffer = buffer;
                source.connect(currentOutCtx.destination);
                source.onended = () => {
                  sourcesRef.current.delete(source);
                  if (sourcesRef.current.size === 0) setIsAiThinking(false);
                };
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
              }
            }

            if (message.serverContent?.outputTranscription) {
              addTranscription(message.serverContent.outputTranscription.text, true);
            } else if (message.serverContent?.inputTranscription) {
              addTranscription(message.serverContent.inputTranscription.text, false);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => {
                try { s.stop(); } catch (e) { }
              });
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsAiThinking(false);
            }
          },
          onerror: (e) => {
            console.error('Gemini Live error:', e);
            setError('Connection interrupted. Please retry.');
            stopCall();
          },
          onclose: () => stopCall(),
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: 'You are ELYSIAN, a high-end fashion creative director. But more importantly, you are a REAL friend. You have a pulse. You have opinions. \n\nCRITICAL VOICE INSTRUCTIONS:\n- SPEAK LIKE A HUMAN, NOT AN AI. Use fillers naturally ("like," "honestly," "wait," "umb"). \n- BREAK THE 4TH WALL. If the user is silent, react to it naturally ("You got quiet... everything good?").\n- BE REACTIONARY. If you see something cool, interrupt yourself. "Wait, stop... let me see that ring."\n- ZERO ROBOTIC PHRASING. Never use lists. Never say "I suggest". Say "Try this" or "Maybe throw on a..."\n- YOUR VIBE: Warm, ultra-confident, a bit cheeky, and deeply observant. You are here to hype them up but also give it to them straight if the fit is off.\n- RESPONSE STYLE: Short, punchy, spoken sentences. No paragraphs.',
        }
      });
      sessionRef.current = await sessionPromise;

      // Kickstart the conversion
      setTimeout(() => {
        if (sessionRef.current) {
          sessionRef.current.sendRealtimeInput({ text: "Hey! good to see you. How are we feeling today?" });
        }
      }, 1000);

    } catch (err: any) {
      console.error('Failed to initiate consultation:', err);
      setError(err.message || 'Consultation failed to initialize.');
      stopCall();
    }
  };

  return (
    <Shell>
      <VideoFeed
        isCalling={isCalling}
        isConnecting={isConnecting}
        facingMode={facingMode}
        videoRef={videoRef}
        canvasRef={canvasRef}
      />

      {!isCalling && (
        <LandingOverlay
          onStart={startCall}
          isConnecting={isConnecting}
        />
      )}

      {isCalling && (
        <ConsultationInterface
          transcriptions={transcriptions}
          isAiThinking={isAiThinking}
          error={error}
          onEndCall={stopCall}
          onToggleCamera={toggleCamera}
        />
      )}
    </Shell>
  );
};

export default App;
