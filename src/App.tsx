import { useState, useEffect } from 'react';
import { Mic, Headphones, Radio, QrCode, X } from 'lucide-react';
import { UserRole } from './types.ts';
import SpeakerView from './components/SpeakerView.tsx';
import ListenerView from './components/ListenerView.tsx';
import { QRCodeSVG } from 'qrcode.react';

export default function App() {
  const [role, setRole] = useState<UserRole>(null);
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [showQR, setShowQR] = useState(false);

  useEffect(() => {
    // Determine the WebSocket protocol and dynamically connect to the same host
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    
    const ws = new WebSocket(wsUrl);
    ws.binaryType = 'arraybuffer';

    ws.onopen = () => {
      setIsConnected(true);
    };

    ws.onclose = () => {
      setIsConnected(false);
    };

    setSocket(ws);

    return () => {
      ws.close();
    };
  }, []);

  const renderQRModal = () => {
    if (!showQR) return null;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    
    return (
      <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-sm w-full shadow-2xl relative">
          <button 
            onClick={() => setShowQR(false)} 
            className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
          
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold text-white mb-2">Connect Mobile App</h2>
            <p className="text-sm text-slate-400">Scan this QR code in the Android application to join the session.</p>
          </div>
          
          <div className="bg-white p-4 rounded-2xl flex items-center justify-center mb-6">
            <QRCodeSVG value={wsUrl} size={200} level="H" />
          </div>

          <div className="text-center bg-slate-800/50 rounded-xl p-3 border border-slate-700/50">
             <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Server URL</p>
             <p className="text-sm font-mono text-indigo-300 break-all">{wsUrl}</p>
          </div>
        </div>
      </div>
    );
  };

  if (!role) {
    return (
      <div className="flex flex-col h-screen w-full bg-slate-950 text-slate-200 font-sans overflow-hidden">
        <header className="h-16 shrink-0 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between px-8 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Radio size={20} className="text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">PALESTRA <span className="text-indigo-400">SILENCIOSA</span></h1>
            {isConnected && (
              <span className="ml-4 px-2 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-mono rounded-md shrink-0 hidden sm:inline-block">● LOCAL SERVER ACTIVE</span>
            )}
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right hidden sm:block">
              <p className="text-xs text-slate-500">Network Address</p>
              <p className="text-sm font-mono text-indigo-300">{window.location.host}</p>
            </div>
            <button 
              onClick={() => setShowQR(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-medium transition-colors flex items-center gap-2 shadow-lg shadow-indigo-900/20"
            >
              <QrCode size={16} />
              <span className="hidden sm:inline">Connect App</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex overflow-hidden bg-gradient-to-br from-slate-950 to-slate-900">
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="max-w-md w-full rounded-3xl bg-slate-900/80 border border-slate-800 p-8 shadow-2xl backdrop-blur-lg">
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-indigo-500/10 text-indigo-400 mb-4">
                  <Radio size={32} />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">Join Session</h2>
                <p className="text-slate-400">
                  Select your role to enter the audio channel.
                </p>
              </div>

              <div className="space-y-4">
                <button
                  onClick={() => setRole('speaker')}
                  className="w-full relative flex items-center justify-between p-4 rounded-xl border border-slate-700 bg-slate-800/50 hover:bg-slate-800 transition-colors group shadow-lg shadow-black/20"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-indigo-500/10 text-indigo-400 p-3 rounded-lg group-hover:scale-110 transition-transform">
                      <Mic size={24} />
                    </div>
                    <div className="text-left">
                      <h3 className="font-medium text-lg text-white">Palestrante</h3>
                      <p className="text-sm text-slate-400">Transmitir seu áudio</p>
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => setRole('listener')}
                  className="w-full relative flex items-center justify-between p-4 rounded-xl border border-slate-700 bg-slate-800/50 hover:bg-slate-800 transition-colors group shadow-lg shadow-black/20"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-emerald-500/10 text-emerald-400 p-3 rounded-lg group-hover:scale-110 transition-transform">
                      <Headphones size={24} />
                    </div>
                    <div className="text-left">
                      <h3 className="font-medium text-lg text-white">Ouvinte</h3>
                      <p className="text-sm text-slate-400">Sintonizar na palestra</p>
                    </div>
                  </div>
                </button>
              </div>
              
              <div className="mt-8 text-center text-sm text-slate-500 font-mono">
                {isConnected ? (
                  <span className="flex items-center justify-center gap-2 text-indigo-300">
                    <span className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]"></span>
                    Connected to WebSockets
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-slate-600 animate-pulse"></span>
                    Connecting...
                  </span>
                )}
              </div>
            </div>
          </div>
        </main>
        {renderQRModal()}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full bg-slate-950 text-slate-200 font-sans overflow-hidden">
      <header className="h-16 shrink-0 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between px-8 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Radio size={20} className="text-white" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">PALESTRA <span className="text-indigo-400">SILENCIOSA</span></h1>
          {isConnected && (
            <span className="ml-4 px-2 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-mono rounded-md shrink-0 hidden sm:inline-block">● LOCAL SERVER ACTIVE</span>
          )}
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right hidden sm:block">
            <p className="text-xs text-slate-500">Network Address</p>
            <p className="text-sm font-mono text-indigo-300">{window.location.host}</p>
          </div>
          <button 
            onClick={() => setShowQR(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-sm font-medium transition-colors flex items-center gap-2 shadow-lg shadow-indigo-900/20"
          >
            <QrCode size={16} />
            <span className="hidden sm:inline">Connect App</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex py-8 px-4 bg-gradient-to-br from-slate-950 to-slate-900 overflow-y-auto">
          <div className="max-w-4xl w-full mx-auto flex flex-col">
            <button
              onClick={() => {
                setRole(null);
                // Optionally tell the server we unjoined, but simpler to just reconnect or ignore.
              }}
              className="mb-6 self-start text-xs font-semibold text-slate-500 uppercase tracking-widest hover:text-white transition-colors"
            >
              &larr; Return to Selection
            </button>

            {role === 'speaker' && socket && <SpeakerView socket={socket} />}
            {role === 'listener' && socket && <ListenerView socket={socket} />}
          </div>
        </div>
      </main>
      {renderQRModal()}
    </div>
  );
}
