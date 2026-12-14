import { useEchoStore } from '../stores/echoStore';

const MALE_VOICE_KEYWORDS = ['david', 'mark', 'george', 'james', 'richard', 'male', 'guy', 'ryan', 'aaron'];
const FEMALE_VOICE_KEYWORDS = ['zira', 'hazel', 'susan', 'eva', 'female', 'woman', 'girl', 'linda', 'salli', 'joanna'];

class EchoWebSocketService {
  constructor() {
    this.ws = null;
    this.reconnectTimer = null;
    this.speakTimer = null;
    this.voicesLoaded = false;
    this.cachedMaleVoice = null;

    // Pre-cache voices when browser loads them
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        this.cachedMaleVoice = null; // reset cache, will be rebuilt on next speak
        this.voicesLoaded = true;
      };
    }
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const store = useEchoStore.getState();

    try {
      this.ws = new WebSocket('ws://127.0.0.1:8000/ws');

      this.ws.onopen = () => {
        store.setConnected(true);
        console.log('[WS] Connected to ECHO backend');
      };

      this.ws.onmessage = (e) => {
        try {
          this.handleEvent(JSON.parse(e.data));
        } catch (err) {
          console.error('[WS] Parse error:', err);
        }
      };

      this.ws.onclose = () => {
        store.setConnected(false);
        store.setStatus('IDLE', 'BACKEND DISCONNECTED');
        this.ws = null;
        this.scheduleReconnect();
      };

      this.ws.onerror = () => {
        if (this.ws) { try { this.ws.close(); } catch (e) {} this.ws = null; }
      };
    } catch (e) {
      this.scheduleReconnect();
    }
  }

  scheduleReconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => this.connect(), 2000);
  }

  getMaleVoice() {
    if (this.cachedMaleVoice) return this.cachedMaleVoice;

    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    // First try: exact male keyword match
    let voice = voices.find(v =>
      v.lang.startsWith('en') &&
      MALE_VOICE_KEYWORDS.some(kw => v.name.toLowerCase().includes(kw))
    );

    // Second try: English voice that is NOT female
    if (!voice) {
      voice = voices.find(v =>
        v.lang.startsWith('en') &&
        !FEMALE_VOICE_KEYWORDS.some(kw => v.name.toLowerCase().includes(kw))
      );
    }

    // Third try: any English voice
    if (!voice) {
      voice = voices.find(v => v.lang.startsWith('en'));
    }

    this.cachedMaleVoice = voice || null;
    return this.cachedMaleVoice;
  }

  stopSpeaking() {
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    if (this.speakTimer) {
      clearTimeout(this.speakTimer);
      this.speakTimer = null;
    }
    useEchoStore.getState().setStatus('IDLE');
  }

  speakResponse(text) {
    if (!('speechSynthesis' in window)) return;
    const store = useEchoStore.getState();
    if (!store.voiceEnabled) return;

    this.stopSpeaking();

    // Clean text for natural speech synthesis
    let clean = text
      // Remove tables, code blocks, URLs
      .replace(/\|.*?\|/g, '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`.*?`/g, '')
      .replace(/https?:\/\/\S+/g, '')
      // Remove markdown symbols
      .replace(/[*#_{}\[\]]/g, '')
      .replace(/--+/g, '')
      .replace(/\n+/g, '. ')
      .replace(/\s+/g, ' ')
      .trim();

    // Make speech concise: if very long, take the first 2-3 sentences or ~250 characters
    const sentences = clean.match(/[^.!?]+[.!?]+/g);
    if (sentences && sentences.length > 2) {
      clean = sentences.slice(0, 2).join(' ');
    } else if (clean.length > 280) {
      const trimmed = clean.substring(0, 280);
      const lastPeriod = Math.max(trimmed.lastIndexOf('.'), trimmed.lastIndexOf('!'), trimmed.lastIndexOf('?'));
      clean = lastPeriod > 100 ? trimmed.substring(0, lastPeriod + 1) : trimmed + '.';
    }

    if (!clean || clean.length < 2) return;

    const speak = () => {
      try {
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume();
      } catch (e) {}

      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      utterance.lang = 'en-US';

      const voice = this.getMaleVoice();
      if (voice) utterance.voice = voice;

      // Retain global reference so browser garbage collection never aborts audio
      window._activeSpeechUtterance = utterance;
      this.activeUtterance = utterance;

      store.setStatus('SPEAKING');

      utterance.onstart = () => {
        console.log('[Speech] Speaking:', clean.substring(0, 50));
      };

      utterance.onend = () => {
        window._activeSpeechUtterance = null;
        this.activeUtterance = null;
        if (this.speakTimer) { clearTimeout(this.speakTimer); this.speakTimer = null; }
        if (clean.toLowerCase().includes('listening') || clean.toLowerCase().includes('help you')) {
          store.setStatus('LISTENING', 'LISTENING FOR COMMAND...');
        } else {
          store.setStatus('IDLE');
        }
      };

      utterance.onerror = (e) => {
        console.warn('[Speech Error]:', e);
        window._activeSpeechUtterance = null;
        this.activeUtterance = null;
        if (this.speakTimer) { clearTimeout(this.speakTimer); this.speakTimer = null; }
        store.setStatus('IDLE');
      };

      const estimatedMs = Math.max(2000, clean.length * 80);
      this.speakTimer = setTimeout(() => {
        if (useEchoStore.getState().status === 'SPEAKING') {
          store.setStatus('IDLE');
        }
      }, estimatedMs);

      try {
        window.speechSynthesis.speak(utterance);
      } catch (e) {
        console.warn('[Speech] speak failed:', e);
      }
    };

    if (window.speechSynthesis.getVoices().length > 0) {
      speak();
    } else {
      setTimeout(speak, 100);
    }
  }


  handleEvent({ event, data }) {
    const store = useEchoStore.getState();
    switch (event) {
      case 'assistant_idle':
        store.setStatus('IDLE');
        store.setActiveTool(null);
        break;
      case 'assistant_thinking':
        store.setStatus('THINKING');
        break;
      case 'assistant_tool_start':
        store.setStatus('EXECUTING');
        store.setActiveTool(data.tool);
        store.addToolLog({ id: Date.now(), type: 'start', tool: data.tool, arguments: data.arguments, timestamp: new Date().toLocaleTimeString() });
        break;
      case 'assistant_tool_end':
        store.addToolLog({ id: Date.now(), type: 'end', tool: data.tool, result: data.result, timestamp: new Date().toLocaleTimeString() });
        break;
      case 'assistant_response':
        store.addMessage({
          id: Date.now() + Math.random(),
          sender: 'assistant',
          content: data.reply,
          tool_used: data.tool_used,
          tool_result: data.tool_result,
          timestamp: new Date().toLocaleTimeString()
        });
        this.speakResponse(data.reply);
        break;
      default:
        break;
    }
  }

  sendMessage(text) {
    const store = useEchoStore.getState();
    const displayContent = (text === 'echo_alone' || text === 'jindan_alone') ? 'Echo!' : text;
    store.addMessage({
      id: Date.now() + Math.random(),
      sender: 'user',
      content: displayContent,
      timestamp: new Date().toLocaleTimeString()
    });

    const send = () => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ event: 'send_message', data: { message: text } }));
      }
    };

    if (this.ws?.readyState === WebSocket.OPEN) {
      send();
    } else {
      this.connect();
      setTimeout(send, 600);
    }
  }
}

export const wsService = new EchoWebSocketService();
