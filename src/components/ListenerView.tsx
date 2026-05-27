import { useState, useRef, useEffect, useCallback } from 'react';
import { Headphones, Square, Play, Volume2 } from 'lucide-react';

interface Props {
  socket: WebSocket;
}

export default function ListenerView({ socket }: Props) {
  const [isPlaying, setIsPlaying] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaSourceRef = useRef<MediaSource | null>(null);
  const sourceBufferRef = useRef<SourceBuffer | null>(null);
  const queueRef = useRef<ArrayBuffer[]>([]);
  const listenerRef = useRef<((event: MessageEvent) => void) | null>(null);

  useEffect(() => {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'join', role: 'listener' }));
    } else {
      socket.addEventListener('open', () => {
        socket.send(JSON.stringify({ type: 'join', role: 'listener' }));
      });
    }
    
    return () => {
      stopPlaying();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  const processQueue = useCallback(() => {
    const sourceBuffer = sourceBufferRef.current;
    if (!sourceBuffer || sourceBuffer.updating || queueRef.current.length === 0) return;

    try {
      const buffer = queueRef.current.shift();
      if (buffer) {
        sourceBuffer.appendBuffer(buffer);
      }
    } catch (e) {
      console.error('Error appending buffer:', e);
    }
  }, []);

  const startPlaying = async () => {
    if (!audioRef.current) return;

    mediaSourceRef.current = new MediaSource();
    audioRef.current.src = URL.createObjectURL(mediaSourceRef.current);

    mediaSourceRef.current.addEventListener('sourceopen', () => {
      let mimeType = 'audio/webm; codecs="opus"';
      if (!MediaSource.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm'; // Fallback
      }

      try {
        const sourceBuffer = mediaSourceRef.current!.addSourceBuffer(mimeType);
        sourceBuffer.mode = 'sequence';
        
        sourceBuffer.addEventListener('updateend', processQueue);
        sourceBufferRef.current = sourceBuffer;
        
        const handleMessage = (event: MessageEvent) => {
          if (event.data instanceof ArrayBuffer) {
            queueRef.current.push(event.data);
            processQueue();
          }
        };

        socket.addEventListener('message', handleMessage);
        listenerRef.current = handleMessage;

      } catch (err) {
        console.error('Error creating SourceBuffer:', err);
      }
    });

    try {
      await audioRef.current.play();
      setIsPlaying(true);
    } catch (err) {
      console.error('Auto-play blocked or failed:', err);
    }
  };

  const stopPlaying = () => {
    if (listenerRef.current) {
      socket.removeEventListener('message', listenerRef.current);
      listenerRef.current = null;
    }
    if (audioRef.current) {
        audioRef.current.pause();
    }
    if (mediaSourceRef.current && mediaSourceRef.current.readyState === 'open') {
        try {
            mediaSourceRef.current.endOfStream();
        } catch (e) {}
    }
    queueRef.current = [];
    setIsPlaying(false);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center w-full max-w-4xl mx-auto">
      <audio ref={audioRef} className="hidden" />

      <div className="flex-1 flex flex-col items-center justify-center w-full">
        {isPlaying ? (
          <div className="relative w-full max-w-2xl h-64 flex items-center justify-center gap-2">
            <div className="w-2 h-10 bg-emerald-500/20 rounded-full animate-[ping_1.5s_infinite]"></div>
            <div className="w-2 h-16 bg-emerald-500/40 rounded-full animate-[ping_1s_infinite_100ms]"></div>
            <div className="w-2 h-24 bg-emerald-500/60 rounded-full animate-[ping_1.2s_infinite_200ms]"></div>
            <div className="w-2 h-32 bg-emerald-500 rounded-full shadow-[0_0_20px_rgba(16,185,129,0.4)] animate-[ping_0.8s_infinite]"></div>
            <div className="w-2 h-24 bg-emerald-500/60 rounded-full animate-[ping_1.2s_infinite_300ms]"></div>
            <div className="w-2 h-16 bg-emerald-500/40 rounded-full animate-[ping_1s_infinite_400ms]"></div>
            <div className="w-2 h-10 bg-emerald-500/20 rounded-full animate-[ping_1.5s_infinite_500ms]"></div>
            
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center bg-slate-950/40 px-8 py-4 rounded-3xl backdrop-blur-sm">
                <span className="text-4xl font-black text-white tracking-tighter flex items-center justify-center gap-3">
                  <Volume2 size={32} className="text-emerald-400" />
                  Receiving
                </span>
                <p className="text-slate-400 font-medium uppercase tracking-[0.3em] mt-2 text-xs">
                  Audio Stream
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative w-full max-w-2xl h-64 flex items-center justify-center">
             <div className="text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-slate-800/50 border border-slate-700/50 text-slate-400 mb-6 shadow-inner">
                 <Headphones size={40} />
              </div>
              <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">Ready to Listen</h2>
              <p className="text-slate-400 max-w-xs mx-auto text-sm leading-relaxed">
                Connect to the audio channel to hear the speaker in real-time.
              </p>
             </div>
          </div>
        )}

        <div className="mt-16 flex items-center justify-center gap-12 opacity-80">
          <div className="text-center">
            <p className="text-2xl font-bold text-white">WebSocket</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] mt-2">Network</p>
          </div>
          <div className="w-px h-10 bg-slate-800"></div>
          <div className="text-center">
            <p className="text-2xl font-bold text-emerald-400">Optimum</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] mt-2">Latency</p>
          </div>
        </div>
      </div>

      <div className="mt-12 w-full p-6 bg-slate-900/80 border border-slate-800 rounded-3xl flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-800 flex items-center justify-center border border-slate-700">
            <Headphones className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">Ouvinte</p>
            <p className="text-xs text-slate-400">Web Client</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           {isPlaying ? (
             <button
                onClick={stopPlaying}
                className="h-12 px-8 flex items-center justify-center gap-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold rounded-2xl transition-all active:scale-95 shadow-lg"
             >
                <Square size={16} className="fill-current text-red-500" />
                <span className="text-sm tracking-wide">DISCONNECT</span>
             </button>
           ) : (
             <button
                onClick={startPlaying}
                className="h-12 px-8 flex items-center justify-center gap-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl transition-all active:scale-95 shadow-lg shadow-emerald-900/20"
             >
                <Play size={18} className="fill-current" />
                <span className="text-sm tracking-wide">CONNECT</span>
             </button>
           )}
        </div>
      </div>
    </div>
  );
}
