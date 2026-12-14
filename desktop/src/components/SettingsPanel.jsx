import React, { useEffect, useState } from 'react';
import { Settings, Cpu, Sparkles, Key, CheckCircle2, RefreshCw, ExternalLink, ShieldCheck, Zap } from 'lucide-react';
import axios from 'axios';

export const SettingsPanel = () => {
  const [serverStatus, setServerStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // AI Provider Form state
  const [provider, setProvider] = useState('gemini');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState('gemini-1.5-flash');
  const [groqApiKey, setGroqApiKey] = useState('');
  const [groqModel, setGroqModel] = useState('llama-3.3-70b-versatile');
  const [ollamaUrl, setOllamaUrl] = useState('http://localhost:11434');
  const [ollamaModel, setOllamaModel] = useState('llama3');

  const checkHealthAndLoadSettings = async () => {
    setLoading(true);
    try {
      const [healthRes, settingsRes] = await Promise.all([
        axios.get('http://127.0.0.1:8000/'),
        axios.get('http://127.0.0.1:8000/api/settings')
      ]);
      setServerStatus(healthRes.data);
      if (settingsRes.data) {
        const s = settingsRes.data;
        if (s.ai_provider) setProvider(s.ai_provider);
        if (s.gemini_api_key) setGeminiApiKey(s.gemini_api_key);
        if (s.gemini_model) setGeminiModel(s.gemini_model);
        if (s.groq_api_key) setGroqApiKey(s.groq_api_key);
        if (s.groq_model) setGroqModel(s.groq_model);
        if (s.ollama_url) setOllamaUrl(s.ollama_url);
        if (s.ollama_model) setOllamaModel(s.ollama_model);
      }
    } catch (err) {
      setServerStatus({ status: 'offline', error: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);
    try {
      await axios.post('http://127.0.0.1:8000/api/settings', {
        ai_provider: provider,
        gemini_api_key: geminiApiKey,
        gemini_model: geminiModel,
        groq_api_key: groqApiKey,
        groq_model: groqModel,
        ollama_url: ollamaUrl,
        ollama_model: ollamaModel
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
      await checkHealthAndLoadSettings();
    } catch (err) {
      alert(`Error saving settings: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    checkHealthAndLoadSettings();
  }, []);

  return (
    <div className="h-full glass-panel rounded-2xl p-5 overflow-y-auto border border-cyan-500/20 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-cyan-400" />
          <h2 className="text-sm font-bold font-mono tracking-wider text-white uppercase">
            ECHO Brain & AI Configuration
          </h2>
        </div>
        <button
          onClick={checkHealthAndLoadSettings}
          className="p-2 rounded bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 font-mono text-xs border border-cyan-500/30 flex items-center gap-1.5 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Live AI Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl glass-card border border-cyan-500/20 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-300 font-bold uppercase flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-cyan-400" />
              FastAPI Core
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
              serverStatus?.status === 'online' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/20 text-rose-400 border-rose-500/30'
            }`}>
              {serverStatus?.status === 'online' ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">127.0.0.1:8000</p>
        </div>

        <div className="p-4 rounded-xl glass-card border border-cyan-500/20 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-300 font-bold uppercase flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Active Brain Engine
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
              serverStatus?.ai_ready ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
            }`}>
              {serverStatus?.active_provider?.toUpperCase() || 'FALLBACK'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 truncate">
            {serverStatus?.active_model || 'Local Rule Fallback'}
          </p>
        </div>

        <div className="p-4 rounded-xl glass-card border border-cyan-500/20 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-300 font-bold uppercase flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-purple-400" />
              Agent Loop
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              ReAct Enabled
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Observation & Telemetry Synthesis</p>
        </div>
      </div>

      {/* Configuration Form */}
      <form onSubmit={handleSaveSettings} className="p-5 rounded-xl glass-card border border-cyan-500/20 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-700/50 pb-3">
          <h3 className="text-xs font-mono text-cyan-300 font-bold uppercase flex items-center gap-2">
            <Key className="w-4 h-4 text-cyan-400" />
            AI Reasoning Engine Setup
          </h3>
          <span className="text-[11px] text-slate-400">Choose Free Cloud API or Local LLM</span>
        </div>

        {/* Provider Tabs */}
        <div>
          <label className="block text-xs font-mono text-slate-300 mb-2">Select Reasoning Provider:</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'gemini', label: 'Google Gemini (Free)', badge: 'Recommended' },
              { id: 'groq', label: 'Groq Cloud (Free)', badge: 'Ultra-Fast' },
              { id: 'ollama', label: 'Local Ollama', badge: '100% Offline' }
            ].map(p => (
              <button
                type="button"
                key={p.id}
                onClick={() => setProvider(p.id)}
                className={`p-3 rounded-lg border text-left transition-all ${
                  provider === p.id
                    ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-lg shadow-cyan-500/10'
                    : 'border-slate-700 bg-slate-900/50 text-slate-400 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-mono font-bold">{p.label}</div>
                <div className="text-[10px] font-mono text-cyan-400/80 mt-0.5">{p.badge}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Gemini Configuration */}
        {provider === 'gemini' && (
          <div className="space-y-3 bg-slate-950/60 p-4 rounded-lg border border-cyan-500/20">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono text-cyan-300 font-bold">Gemini API Key</label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1 font-mono"
              >
                Get Free Gemini Key <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="password"
              placeholder="Paste your Google AI Studio API key (AIzaSy...)"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <div>
              <label className="text-xs font-mono text-slate-300 mb-1 block">Model Name</label>
              <input
                type="text"
                value={geminiModel}
                onChange={(e) => setGeminiModel(e.target.value)}
                placeholder="gemini-1.5-flash"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>
        )}

        {/* Groq Configuration */}
        {provider === 'groq' && (
          <div className="space-y-3 bg-slate-950/60 p-4 rounded-lg border border-cyan-500/20">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono text-cyan-300 font-bold">Groq API Key</label>
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-cyan-400 hover:underline flex items-center gap-1 font-mono"
              >
                Get Free Groq Key <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <input
              type="password"
              placeholder="Paste your Groq API key (gsk_...)"
              value={groqApiKey}
              onChange={(e) => setGroqApiKey(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <div>
              <label className="text-xs font-mono text-slate-300 mb-1 block">Model Name</label>
              <input
                type="text"
                value={groqModel}
                onChange={(e) => setGroqModel(e.target.value)}
                placeholder="llama-3.3-70b-versatile"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>
        )}

        {/* Ollama Configuration */}
        {provider === 'ollama' && (
          <div className="space-y-3 bg-slate-950/60 p-4 rounded-lg border border-cyan-500/20">
            <div>
              <label className="text-xs font-mono text-cyan-300 font-bold mb-1 block">Ollama URL</label>
              <input
                type="text"
                value={ollamaUrl}
                onChange={(e) => setOllamaUrl(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-slate-300 mb-1 block">Model Name</label>
              <input
                type="text"
                value={ollamaModel}
                onChange={(e) => setOllamaModel(e.target.value)}
                placeholder="llama3"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
            <div className="text-[11px] font-mono text-slate-400">
              Run <code className="text-cyan-300">ollama run llama3.2</code> in your terminal to start Ollama locally.
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-2">
          {saveSuccess ? (
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono">
              <CheckCircle2 className="w-4 h-4" />
              Settings saved & Brain reloaded!
            </div>
          ) : (
            <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
              Keys are stored locally on your PC
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-mono font-bold text-xs shadow-lg shadow-cyan-500/20 disabled:opacity-50 transition-all flex items-center gap-2"
          >
            {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Save & Activate AI Engine
          </button>
        </div>
      </form>
    </div>
  );
};

