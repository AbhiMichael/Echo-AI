import React, { useState, useRef, useEffect } from 'react';
import { useEchoStore } from '../stores/echoStore';
import { wsService } from '../services/websocket';
import { Send, Mic, Bot, User, Wrench, CheckCircle2 } from 'lucide-react';

export const ChatTranscript = () => {
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef(null);
  const manualRecognitionRef = useRef(null);
  
  const { messages, setStatus } = useEchoStore();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    wsService.sendMessage(inputText.trim());
    setInputText('');
  };

  const toggleListening = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser environment.');
      return;
    }

    if (isListening) {
      if (manualRecognitionRef.current) {
        try { manualRecognitionRef.current.stop(); } catch(e) {}
      }
      setIsListening(false);
      setStatus('IDLE');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    manualRecognitionRef.current = recognition;

    recognition.continuous = false;
    recognition.interimResults = false;

    setIsListening(true);
    setStatus('LISTENING');

    try {
      recognition.start();
    } catch (e) {
      setIsListening(false);
      setStatus('IDLE');
      return;
    }

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputText(transcript);
      wsService.sendMessage(transcript);
      setIsListening(false);
    };

    recognition.onerror = (err) => {
      console.error('Speech error:', err);
      setIsListening(false);
      setStatus('IDLE');
    };

    recognition.onend = () => {
      setIsListening(false);
    };
  };

  return (
    <div className="flex flex-col h-full glass-panel rounded-2xl overflow-hidden border border-cyan-500/20 shadow-2xl">
      {/* Messages Header */}
      <div className="px-5 py-3 border-b border-cyan-500/10 flex items-center justify-between bg-slate-900/60">
        <span className="text-xs font-mono text-cyan-400/80 tracking-wider uppercase flex items-center gap-2">
          <Bot className="w-4 h-4 text-cyan-400" />
          Neural Chat Log
        </span>
        <span className="text-[10px] font-mono text-slate-400">
          {messages.length} Events Logged
        </span>
      </div>

      {/* Chat Messages Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-500 font-mono text-xs space-y-3">
            <Bot className="w-10 h-10 text-cyan-500/40 animate-pulse" />
            <p>ECHO is online. Say <strong>"Echo"</strong> or type a command below.</p>
            <p className="text-[11px] text-slate-600">
              Try: "Echo open Chrome", "Echo what is the time?", "Echo press enter", or "Echo stop".
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'assistant' && (
                <div className="w-7 h-7 rounded-lg bg-cyan-950 border border-cyan-500/40 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-cyan-400" />
                </div>
              )}

              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm shadow-lg leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-r from-cyan-600 to-sky-600 text-white rounded-br-none'
                    : 'glass-card text-slate-200 border border-cyan-500/20 rounded-bl-none'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {msg.tool_used && (
                  <div className="mt-2.5 pt-2 border-t border-cyan-500/20 flex items-center gap-2 text-[11px] font-mono text-cyan-300">
                    <Wrench className="w-3.5 h-3.5 text-amber-400" />
                    <span>Executed Tool: <strong className="text-white">{msg.tool_used}</strong></span>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 ml-auto" />
                  </div>
                )}

                <div className="text-[9px] font-mono text-slate-400/60 text-right mt-1.5">
                  {msg.timestamp}
                </div>
              </div>

              {msg.sender === 'user' && (
                <div className="w-7 h-7 rounded-lg bg-sky-900 border border-sky-400/40 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-sky-200" />
                </div>
              )}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-cyan-500/20 bg-slate-950/80 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleListening}
          className={`p-3 rounded-xl border transition-all ${
            isListening
              ? 'bg-rose-500/20 border-rose-500 text-rose-400 animate-pulse'
              : 'glass-card border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10'
          }`}
          title="Push to Talk"
        >
          <Mic className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Command ECHO (e.g. 'Echo open Chrome', 'What is the time?')..."
          className="flex-1 bg-slate-900/90 border border-cyan-500/20 rounded-xl px-4 py-3 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition"
        />

        <button
          type="submit"
          disabled={!inputText.trim()}
          className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white p-3 rounded-xl font-medium disabled:opacity-40 transition shadow-lg shadow-cyan-500/20"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
