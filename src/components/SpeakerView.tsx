import { useState, useRef, useEffect } from 'react';
import { Mic, Square, AlertCircle, Radio } from 'lucide-react';

interface Props {
  socket: WebSocket;
}

export default function SpeakerView({ socket }: Props) {
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isRecording) {
      interval = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);
    } else {
      setDuration(0);
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  useEffect(() => {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'join', role: 'speaker' }));
    } else {
      socket.addEventListener('open', () => {
        socket.send(JSON.stringify({ type: 'join', role: 'speaker' }));
      });
    }

    return () => {
      stopRecording();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      // Try to use a mimeType that both the browser and Android exo-player might enjoy
      // Opus in WebM is very widely supported.
      let options = { mimeType: 'audio/webm;codecs=opus' };
      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        // Fallback to let the browser choose default
        options = { mimeType: '' };
      }

      const mediaRecorder = new MediaRecorder(stream, options);
      
      mediaRecorder.ondataavailable = async (e) => {
        if (e.data.size > 0 && socket.readyState === WebSocket.OPEN) {
          const buffer = await e.data.arrayBuffer(); 
          // Emit raw buffer over native WebSocket
          socket.send(buffer);
        }
      };

      // 250ms chunks for low-latency
      mediaRecorder.start(250);
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setError('Não foi possível acessar o microfone. Verifique as permissões do navegador.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    setIsRecording(false);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center w-full max-w-4xl mx-auto">
      <div className="flex-1 flex flex-col items-center justify-center w-full">
        {error && (
          <div className="mb-6 w-full max-w-2xl p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-3 text-red-400">
            <AlertCircle size={20} />
            <p className="text-sm font-medium">{error}</p>
          </div>
        )}

        {isRecording ? (
          <div className="relative w-full max-w-2xl h-64 flex items-center justify-center gap-2">
            <div className="w-3 h-12 bg-indigo-500/20 rounded-full animate-pulse"></div>
            <div className="w-3 h-24 bg-indigo-500/40 rounded-full animate-pulse delay-75"></div>
            <div className="w-3 h-48 bg-indigo-500/60 rounded-full animate-pulse delay-150"></div>
            <div className="w-3 h-64 bg-indigo-500 rounded-full shadow-[0_0_30px_rgba(99,102,241,0.3)] animate-pulse delay-200"></div>
            <div className="w-3 h-52 bg-indigo-500/60 rounded-full animate-pulse delay-[250ms]"></div>
            <div className="w-3 h-32 bg-indigo-500/40 rounded-full animate-pulse delay-300"></div>
            <div className="w-3 h-16 bg-indigo-500/20 rounded-full animate-pulse delay-[350ms]"></div>
            
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center bg-slate-950/40 px-8 py-4 rounded-3xl backdrop-blur-sm">
                <span className="text-6xl font-black text-white tracking-tighter">
                  {Math.floor(duration / 60).toString().padStart(2, '0')}:{(duration % 60).toString().padStart(2, '0')}
                </span>
                <p className="text-slate-400 font-medium uppercase tracking-[0.3em] mt-2 text-xs">
                  Session Duration
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative w-full max-w-2xl h-64 flex items-center justify-center">
             <div className="text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-slate-800/50 border border-slate-700/50 text-slate-400 mb-6 shadow-inner">
                 <Mic size={40} />
              </div>
              <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Ready to Broadcast</h2>
              <p className="text-slate-400 max-w-xs mx-auto text-sm leading-relaxed">
                Click the start button below to begin streaming your microphone to all connected listeners.
              </p>
             </div>
          </div>
        )}

        <div className="mt-16 flex items-center justify-center gap-12 opacity-80">
          <div className="text-center">
            <p className="text-2xl font-bold text-white">Opus</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] mt-2">Codec</p>
          </div>
          <div className="w-px h-10 bg-slate-800"></div>
          <div className="text-center">
            <p className="text-2xl font-bold text-emerald-400">WebM</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] mt-2">Format</p>
          </div>
          <div className="w-px h-10 bg-slate-800"></div>
          <div className="text-center">
            <p className="text-2xl font-bold text-indigo-400">{isRecording ? 'Live' : 'Ready'}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] mt-2">Status</p>
          </div>
        </div>
      </div>

      <div className="mt-12 w-full p-6 bg-slate-900/80 border border-slate-800 rounded-3xl flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center border border-slate-700">
            <Mic className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Palestrante</p>
            <p className="text-xs text-slate-400">Local Microphone</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           {isRecording ? (
             <button
                onClick={stopRecording}
                className="h-12 px-8 flex items-center justify-center gap-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-2xl transition-all active:scale-95 shadow-lg shadow-red-900/20"
             >
                <Square size={16} className="fill-current" />
                <span className="text-sm tracking-wide">STOP STREAMING</span>
             </button>
           ) : (
             <button
                onClick={startRecording}
                className="h-12 px-8 flex items-center justify-center gap-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl transition-all active:scale-95 shadow-lg shadow-indigo-900/20"
             >
                <Radio size={18} />
                <span className="text-sm tracking-wide">START STREAMING</span>
             </button>
           )}
        </div>
      </div>
    </div>
  );
}
