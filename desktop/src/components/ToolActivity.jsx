import React, { useEffect, useState } from 'react';
import { useEchoStore } from '../stores/echoStore';
import { Terminal, ShieldCheck, Play, CheckCircle, AlertTriangle } from 'lucide-react';
import axios from 'axios';

export const ToolActivity = () => {
  const { toolLogs, activeTool } = useEchoStore();
  const [registeredTools, setRegisteredTools] = useState({});

  useEffect(() => {
    axios.get('http://127.0.0.1:8000/api/tools')
      .then(res => setRegisteredTools(res.data))
      .catch(err => console.error('Failed to fetch tools:', err));
  }, []);

  const handleManualExecute = (toolName) => {
    axios.post('http://127.0.0.1:8000/api/tools/execute', { tool: toolName, arguments: {} })
      .then(res => console.log('Tool Executed:', res.data))
      .catch(err => console.error(err));
  };

  return (
    <div className="h-full glass-panel rounded-2xl p-5 overflow-y-auto border border-cyan-500/20 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-5 h-5 text-cyan-400" />
          <h2 className="text-sm font-bold font-mono tracking-wider text-white uppercase">
            Computer Tool Registry & Telemetry
          </h2>
        </div>
        <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-mono border border-emerald-500/30 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          Sandboxed Execution
        </span>
      </div>

      {/* Real-time Tool Activity Feed */}
      <div>
        <h3 className="text-xs font-mono text-cyan-400/80 tracking-wide uppercase mb-3">
          Live Tool Execution Feed
        </h3>
        {toolLogs.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-500 font-mono text-xs text-center">
            No tool actions recorded yet. Ask ECHO to perform a system action.
          </div>
        ) : (
          <div className="space-y-2">
            {toolLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl glass-card border border-cyan-500/20 flex flex-col gap-1 text-xs font-mono"
              >
                <div className="flex items-center justify-between">
                  <span className="text-cyan-300 font-bold flex items-center gap-1.5">
                    {log.type === 'start' ? (
                      <Play className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                    ) : (
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    {log.tool}
                  </span>
                  <span className="text-[10px] text-slate-400">{log.timestamp}</span>
                </div>

                {log.arguments && Object.keys(log.arguments).length > 0 && (
                  <div className="text-[11px] text-slate-300 bg-slate-950/70 p-2 rounded border border-slate-800">
                    Args: {JSON.stringify(log.arguments)}
                  </div>
                )}

                {log.result && (
                  <div className="text-[11px] text-emerald-300/90 bg-emerald-950/30 p-2 rounded border border-emerald-500/20">
                    Result: {log.result.message || JSON.stringify(log.result)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Registered Safe Tools Grid */}
      <div>
        <h3 className="text-xs font-mono text-cyan-400/80 tracking-wide uppercase mb-3">
          Registered Safe Tools ({Object.keys(registeredTools).length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Object.entries(registeredTools).map(([name, info]) => (
            <div
              key={name}
              className={`p-3 rounded-xl glass-card border transition-all ${
                activeTool === name ? 'border-amber-400 bg-amber-500/10 shadow-lg' : 'border-cyan-500/20 hover:border-cyan-400/50'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono font-bold text-xs text-slate-100">{name}</span>
                <button
                  onClick={() => handleManualExecute(name)}
                  className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-[10px] font-mono border border-cyan-500/30"
                >
                  Test Tool
                </button>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">{info.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
