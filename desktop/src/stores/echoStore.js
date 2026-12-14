import { create } from 'zustand';

export const useEchoStore = create((set, get) => ({
  // Assistant State: IDLE, LISTENING, THINKING, EXECUTING, SPEAKING
  status: 'IDLE',
  statusText: 'ECHO ONLINE',
  connected: false,
  ollamaConnected: false,
  voiceEnabled: true,
  wakeWordActive: true,
  
  messages: [],
  activeTool: null,
  toolLogs: [],
  reminders: [],
  activeTab: 'chat',
  
  // Actions
  setStatus: (status, text = null) => {
    let statusText = text;
    if (!text) {
      switch (status) {
        case 'IDLE': statusText = 'READY FOR COMMANDS'; break;
        case 'LISTENING': statusText = 'LISTENING FOR "ECHO"...'; break;
        case 'THINKING': statusText = 'PROCESSING INTENT...'; break;
        case 'EXECUTING': statusText = 'EXECUTING SYSTEM ACTION...'; break;
        case 'SPEAKING': statusText = 'RESPONDING...'; break;
        default: statusText = 'ECHO ONLINE';
      }
    }
    set({ status, statusText });
  },

  setConnected: (connected) => set({ connected }),
  setOllamaConnected: (ollamaConnected) => set({ ollamaConnected }),
  toggleVoiceEnabled: () => set((state) => ({ voiceEnabled: !state.voiceEnabled })),
  toggleWakeWord: () => set((state) => ({ wakeWordActive: !state.wakeWordActive })),
  
  setMessages: (messages) => set({ messages }),
  addMessage: (msg) => set((state) => {
    // Prevent duplicate messages if added within 500ms with same content
    const last = state.messages[state.messages.length - 1];
    if (last && last.sender === msg.sender && last.content === msg.content) {
      return state;
    }
    return { messages: [...state.messages, msg] };
  }),
  
  setActiveTool: (tool) => set({ activeTool: tool }),
  addToolLog: (log) => set((state) => ({ 
    toolLogs: [log, ...state.toolLogs].slice(0, 30) 
  })),

  setReminders: (reminders) => set({ reminders }),
  addReminder: (rem) => set((state) => ({ reminders: [rem, ...state.reminders] })),
  
  setActiveTab: (tab) => set({ activeTab: tab })
}));
