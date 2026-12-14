import React, { useEffect } from 'react';
import { StatusHeader } from './components/StatusHeader';
import { EchoOrb } from './components/EchoOrb';
import { ChatTranscript } from './components/ChatTranscript';
import { ToolActivity } from './components/ToolActivity';
import { MemoryPanel } from './components/MemoryPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { WakeWordListener } from './components/WakeWordListener';
import { useEchoStore } from './stores/echoStore';
import { wsService } from './services/websocket';
import { Activity, ShieldAlert, Radio } from 'lucide-react';

export default function App() {
  const { activeTab, wakeWordActive } = useEchoStore();

  useEffect(() => {
    wsService.connect();
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 font-sans overflow-hidden">
      {/* Background Continuous Wake-Word Listener */}
      <WakeWordListener />

      {/* HUD Top Bar */}
      <StatusHeader />

      {/* Main Workspace Dashboard */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 p-5 overflow-hidden">
        {/* Left Column: Sci-Fi Visual Core & Telemetry (4 Cols) */}
        <div className="lg:col-span-4 flex flex-col gap-4 h-full overflow-hidden">
          {/* Animated Glowing Orb Core Card */}
          <div className="glass-panel rounded-2xl p-4 flex flex-col items-center justify-center border border-cyan-500/20 shadow-2xl relative overflow-hidden">
            <div className="absolute top-3 left-4 text-[10px] font-mono text-cyan-400/60 uppercase tracking-widest flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              Core Dynamics
            </div>

            <EchoOrb />

            <div className="w-full bg-slate-900/80 rounded-xl p-3 border border-cyan-500/10 text-center font-mono text-xs text-slate-300">
              <p className="text-[11px] text-cyan-400 font-semibold mb-0.5">ECHO INTELLIGENCE OPERATING SYSTEM</p>
              <p className="text-[10px] text-slate-400">Local-First • Privacy Focused • Autonomous Tools</p>
            </div>
          </div>

          {/* Wake Word Status HUD Banner */}
          <div className="glass-card rounded-xl p-3.5 border border-cyan-500/20 flex items-center gap-3 text-xs font-mono">
            <Radio className={`w-5 h-5 shrink-0 ${wakeWordActive ? 'text-emerald-400 animate-pulse' : 'text-slate-500'}`} />
            <div>
              <div className="text-emerald-400 font-bold text-[11px]">
                {wakeWordActive ? 'BACKGROUND WAKE-WORD LISTENER ACTIVE' : 'WAKE WORD PAUSED'}
              </div>
              <div className="text-[10px] text-slate-400">
                {wakeWordActive ? 'Say "Echo" anytime (even when minimized) to command' : 'Click WAKE "ECHO" in top bar to resume'}
              </div>
            </div>
          </div>

          {/* Security Banner */}
          <div className="glass-card rounded-xl p-3.5 border border-cyan-500/20 flex items-center gap-3 text-xs font-mono">
            <ShieldAlert className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <div className="text-emerald-400 font-bold text-[11px]">SAFE tool execution sandbox ACTIVE</div>
              <div className="text-[10px] text-slate-400">Zero unvalidated shell commands permitted.</div>
            </div>
          </div>
        </div>

        {/* Right Column: Active Module View (8 Cols) */}
        <div className="lg:col-span-8 h-full overflow-hidden">
          {activeTab === 'chat' && <ChatTranscript />}
          {activeTab === 'tools' && <ToolActivity />}
          {activeTab === 'memory' && <MemoryPanel />}
          {activeTab === 'settings' && <SettingsPanel />}
        </div>
      </main>
    </div>
  );
}
