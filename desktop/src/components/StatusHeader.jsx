import React from 'react';
import { useEchoStore } from '../stores/echoStore';
import { Cpu, Wifi, Database, Settings, MessageSquare, Terminal, Volume2, VolumeX, Mic, MicOff } from 'lucide-react';

export const StatusHeader = () => {
  const { 
    status, 
    statusText, 
    connected, 
    activeTab, 
    setActiveTab, 
    voiceEnabled, 
    toggleVoiceEnabled,
    wakeWordActive,
    toggleWakeWord
  } = useEchoStore();

  const getStatusColor = () => {
    switch (status) {
      case 'LISTENING': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
      case 'THINKING': return 'bg-purple-500/20 text-purple-400 border-purple-500/40';
      case 'EXECUTING': return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      case 'SPEAKING': return 'bg-sky-500/20 text-sky-300 border-sky-500/40 animate-pulse';
      default: return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40';
    }
  };

  return (
    <header className="glass-panel border-b border-cyan-500/20 px-6 py-3 flex items-center justify-between">
      {/* Brand Title */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center shadow-lg shadow-cyan-500/30">
          <Cpu className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold font-mono tracking-wider bg-gradient-to-r from-cyan-300 via-sky-200 to-white bg-clip-text text-transparent">
            ECHO
          </h1>
          <p className="text-[10px] font-mono text-cyan-400/60 uppercase tracking-widest">
            Local AI Desktop OS
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'chat'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Assistant
        </button>

        <button
          onClick={() => setActiveTab('tools')}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'tools'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          Tools
        </button>

        <button
          onClick={() => setActiveTab('memory')}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'memory'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          Memory
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
            activeTab === 'settings'
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          Settings
        </button>
      </nav>

      {/* System Status & Voice Controls */}
      <div className="flex items-center gap-3">
        {/* Background Wake Word Listener Toggle */}
        <button
          onClick={toggleWakeWord}
          className={`flex items-center gap-1.5 text-xs font-mono px-3 py-1 rounded-lg border transition-all ${
            wakeWordActive
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
              : 'bg-slate-850 text-slate-400 border-slate-700 hover:text-slate-200'
          }`}
          title={wakeWordActive ? 'Background Wake-Word Active ("Say Echo")' : 'Wake-Word Muted'}
        >
          {wakeWordActive ? <Mic className="w-3.5 h-3.5 text-emerald-400 animate-pulse" /> : <MicOff className="w-3.5 h-3.5" />}
          <span>WAKE "ECHO": {wakeWordActive ? 'ON' : 'OFF'}</span>
        </button>

        {/* AI Voice Speech Output Toggle */}
        <button
          onClick={toggleVoiceEnabled}
          className={`flex items-center gap-1.5 text-xs font-mono px-3 py-1 rounded-lg border transition-all ${
            voiceEnabled
              ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 shadow-sm'
              : 'bg-slate-850 text-slate-400 border-slate-700 hover:text-slate-200'
          }`}
          title={voiceEnabled ? 'Voice Response Output Enabled' : 'Voice Response Output Muted'}
        >
          {voiceEnabled ? <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> : <VolumeX className="w-3.5 h-3.5" />}
          <span>SPEECH {voiceEnabled ? 'ON' : 'OFF'}</span>
        </button>

        <div className={`px-3 py-1 rounded-full border text-xs font-mono tracking-wide flex items-center gap-2 ${getStatusColor()}`}>
          <span className="w-2 h-2 rounded-full bg-current animate-ping" />
          {statusText}
        </div>

        <div className={`flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg border ${
          connected ? 'bg-emerald-950/40 text-emerald-400 border-emerald-500/30' : 'bg-rose-950/40 text-rose-400 border-rose-500/30'
        }`}>
          <Wifi className="w-3.5 h-3.5" />
          {connected ? 'ONLINE' : 'OFFLINE'}
        </div>
      </div>
    </header>
  );
};
