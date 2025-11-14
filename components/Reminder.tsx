import React, { useState, useRef, useCallback } from 'react';
// FIX: Removed `LiveSession` from import as it's not an exported member of '@google/genai'.
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { MicrophoneIcon, StopIcon } from './icons';
import { encode, decode, decodeAudioData } from '../utils/audio';
import type { ElderlyData, Transcription } from '../types';

// FIX: Added a local type definition for `LiveSession` to resolve the import error.
// This type includes the methods used in this component.
type LiveSession = {
  close: () => void;
  sendRealtimeInput: (input: { media: Blob }) => void;
};

interface ReminderProps {
  data: ElderlyData;
  onReset: () => void;
  apiKey: string;
}

const Reminder: React.FC<ReminderProps> = ({ data, onReset, apiKey }) => {
  type Status = 'idle' | 'connecting' | 'connected' | 'error' | 'closing';
  const [status, setStatus] = useState<Status>('idle');
  const [transcriptions, setTranscriptions] = useState<Transcription[]>([]);

  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  
  // For output audio
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');

  const stopConversation = useCallback(() => {
    setStatus('closing');
    
    // Stop microphone processing
    if (scriptProcessorRef.current && audioContextRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if(mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if(audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }

    // Stop output audio playback
    if (outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
        audioSourcesRef.current.forEach(source => source.stop());
        audioSourcesRef.current.clear();
        outputAudioContextRef.current.close();
    }
    
    // Close Gemini session
    if (sessionPromiseRef.current) {
      sessionPromiseRef.current.then(session => {
        session.close();
        sessionPromiseRef.current = null;
      });
    }

    setTimeout(() => {
        setStatus('idle');
        setTranscriptions([]);
        currentInputTranscriptionRef.current = '';
        currentOutputTranscriptionRef.current = '';
    }, 500)
  }, []);

  const startConversation = async () => {
    setStatus('connecting');
    setTranscriptions([]);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const ai = new GoogleGenAI({ apiKey: apiKey });
      
      const medicationsString = data.medications.map(med => 
        `${med.name} در ساعت(های) ${med.times.join(' و ')}`
      ).join('، و ');
      
      const systemInstruction = `شما یک دوست مهربان و دلسوز برای ${data.name} هستید. هدف شما این است که با او یک گفتگوی کوتاه و دوستانه داشته باشید و به آرامی به او یادآوری کنید که زمان مصرف داروهایش فرا رسیده است. داروها عبارتند از: ${medicationsString}. مکالمه را با سلام و پرسیدن حال او شروع کنید و بسیار صمیمی و شمرده صحبت کنید. در صورت لزوم، می‌توانید به او بگویید که ${data.relativeName} با شماره ${data.relativeContact} برای کمک در دسترس است.`;
      
      sessionPromiseRef.current = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
          systemInstruction,
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onopen: () => {
            setStatus('connected');
            // FIX: Added '(window as any)' to support 'webkitAudioContext' for older browsers and resolve TypeScript error.
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            // FIX: Added '(window as any)' to support 'webkitAudioContext' for older browsers and resolve TypeScript error.
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            nextStartTimeRef.current = 0;

            const source = audioContextRef.current.createMediaStreamSource(stream);
            mediaStreamSourceRef.current = source;
            const scriptProcessor = audioContextRef.current.createScriptProcessor(4096, 1, 1);
            scriptProcessorRef.current = scriptProcessor;

            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob: Blob = {
                data: encode(new Uint8Array(new Int16Array(inputData.map(x => x * 32768)).buffer)),
                mimeType: 'audio/pcm;rate=16000',
              };
              if (sessionPromiseRef.current) {
                sessionPromiseRef.current.then((session) => {
                   session.sendRealtimeInput({ media: pcmBlob });
                });
              }
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextRef.current.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.outputTranscription?.text) {
              currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
            }
            if (message.serverContent?.inputTranscription?.text) {
              currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
            }

            if(message.serverContent?.turnComplete) {
              const fullInput = currentInputTranscriptionRef.current.trim();
              const fullOutput = currentOutputTranscriptionRef.current.trim();

              setTranscriptions(prev => {
                let newTranscriptions = [...prev];
                if(fullInput) newTranscriptions.push({ speaker: 'user', text: fullInput });
                if(fullOutput) newTranscriptions.push({ speaker: 'model', text: fullOutput });
                return newTranscriptions;
              });

              currentInputTranscriptionRef.current = '';
              currentOutputTranscriptionRef.current = '';
            }

            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && outputAudioContextRef.current) {
              const outputCtx = outputAudioContextRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
              
              const audioBuffer = await decodeAudioData(decode(audioData), outputCtx, 24000, 1);
              const source = outputCtx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputCtx.destination);
              source.addEventListener('ended', () => {
                audioSourcesRef.current.delete(source);
              });
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              audioSourcesRef.current.add(source);
            }
          },
          onerror: (e: ErrorEvent) => {
            console.error('Gemini Live Error:', e);
            setStatus('error');
            stopConversation();
          },
          onclose: () => {
            if(status !== 'closing') {
                stopConversation();
            }
          },
        },
      });

    } catch (err) {
      console.error('Failed to get user media', err);
      setStatus('error');
      // FIX: Call stopConversation to clean up resources (e.g., microphone access) if an error occurs during setup.
      stopConversation();
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'idle': return 'برای شروع مکالمه کلیک کنید';
      case 'connecting': return 'در حال اتصال به هوش مصنوعی...';
      case 'connected': return 'اتصال برقرار شد. در حال گوش دادن...';
      case 'closing': return 'در حال پایان مکالمه...';
      case 'error': return 'خطا در برقراری ارتباط. لطفاً دوباره تلاش کنید.';
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-100 p-4">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg p-6 text-center">
        <h1 className="text-2xl font-bold text-gray-800">یادآوری دارو برای <span className="text-indigo-600">{data.name}</span></h1>
        <div className="text-right bg-slate-50 p-4 my-4 rounded-lg border divide-y">
            <div className="py-2 space-y-1">
                <p className="font-bold text-base">برنامه دارویی:</p>
                {data.medications.map((med, index) => (
                    <p key={index} className="font-semibold text-sm">
                        - {med.name}: <span className="font-normal">{med.times.join('، ')}</span>
                    </p>
                ))}
                {data.conditions && <p className="font-semibold text-sm mt-2">ملاحظات: <span className="font-normal">{data.conditions}</span></p>}
            </div>
             <div className="py-2 pt-3">
                <p className="font-semibold">فرد پاسخگو: <span className="font-normal">{data.relativeName} ({data.relativeContact})</span></p>
            </div>
        </div>
        
        <div className="mt-6">
          {status === 'idle' && (
            <button onClick={startConversation} className="flex items-center justify-center w-full py-4 px-6 bg-green-600 text-white font-bold rounded-lg shadow-md hover:bg-green-700 transition-all duration-300 transform hover:scale-105">
              <MicrophoneIcon className="w-6 h-6 ml-2" />
              شروع مکالمه یادآوری
            </button>
          )}

          { (status === 'connecting' || status === 'connected' || status === 'closing' || status === 'error') && (
            <>
            <div className={`flex items-center justify-center p-3 rounded-lg ${status === 'connected' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                <p>{getStatusText()}</p>
                 {status === 'connected' && <span className="relative flex h-3 w-3 ml-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                </span>}
            </div>

            <div dir="rtl" className="mt-4 h-48 overflow-y-auto bg-gray-50 rounded-lg p-3 text-right space-y-2 border">
              {transcriptions.map((t, i) => (
                <div key={i} className={`p-2 rounded-lg ${t.speaker === 'user' ? 'bg-blue-100 text-blue-900' : 'bg-gray-200 text-gray-900'}`}>
                  <span className="font-bold">{t.speaker === 'user' ? 'شما' : 'همراه'}: </span>
                  {t.text}
                </div>
              ))}
              {transcriptions.length === 0 && <p className="text-gray-400 text-center pt-16">رونوشت مکالمه اینجا نمایش داده می‌شود...</p>}
            </div>
             
             <button onClick={stopConversation} disabled={status === 'closing'} className="flex mt-4 items-center justify-center w-full py-3 px-6 bg-red-600 text-white font-bold rounded-lg shadow-md hover:bg-red-700 disabled:bg-red-300 transition-colors">
              <StopIcon className="w-6 h-6 ml-2"/>
              پایان مکالمه
            </button>
            </>
          )}

        </div>

        <button onClick={onReset} className="mt-8 text-sm text-gray-500 hover:text-gray-700 hover:underline">بازگشت به فرم</button>
      </div>
    </div>
  );
};

export default Reminder;