/**
 * ECHO High-Performance Wake-Word Background Listener with Instant Barge-In
 * 
 * Capabilities:
 * - 24/7 continuous responsive wake detection ("Echo", "Hey Echo", "Ok Echo")
 * - Ultra-fast 400ms silence debounce (instant reaction, no multi-second browser delay)
 * - Two-Way Conversational Flow:
 *     * Single-breath: "Echo open chrome" -> opens Chrome in < 1s
 *     * Call-and-response: "Echo!" -> Echo replies "Yes! I'm listening." -> User says "what is the time" -> Echo answers
 * - Instant Barge-in Interruption: Saying "Stop", "Quiet", or "Echo [command]" while speaking immediately cuts speech
 */

import React, { useEffect, useRef } from 'react';
import { useEchoStore } from '../stores/echoStore';
import { wsService } from '../services/websocket';

// Robust regex matching "echo", "hey echo", "ok echo", and phonetic variants
const WAKE_WORD_REGEX = /\b(echo|hecho|ecko|eko|eco|aiko|hey\s*co|ikou|ai\s*co|eggo|acco|jind[a-z]*|jnd[a-z]*)\b/i;

const WAKE_PREFIX_CLEAN_REGEX = /^(?:hey\s+|ok\s+|hi\s+|alright\s+)?(?:echo|hecho|ecko|eko|eco|aiko|jind[a-z]*|jnd[a-z]*)[,\s]*/i;

const STOP_WORDS_REGEX = /\b(stop|stopped|quiet|shut\s*up|cancel|silence|pause|wait|enough|halt|bye|shh|cut|mute)\b/i;

export const WakeWordListener = () => {
  const { wakeWordActive, status, setStatus } = useEchoStore();
  const recognitionRef = useRef(null);
  const isActiveRef = useRef(false);
  const restartTimerRef = useRef(null);
  const heartbeatRef = useRef(null);
  const pendingCommandTimerRef = useRef(null);
  const wakeOnlyTimerRef = useRef(null);
  const lastActionTimeRef = useRef(0);

  // ─── Global Keyboard Hotkey for Instant Interruption (Escape / Space) ────────
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (useEchoStore.getState().status === 'SPEAKING') {
        if (e.key === 'Escape' || e.key === ' ') {
          console.log('[Hotkey Interruption] Stopped speech via key:', e.key);
          wsService.stopSpeaking();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ─── Dispatch Commands to Backend ───────────────────────────────────────────
  const dispatchCommand = (cmd) => {
    if (pendingCommandTimerRef.current) clearTimeout(pendingCommandTimerRef.current);
    if (wakeOnlyTimerRef.current) clearTimeout(wakeOnlyTimerRef.current);

    const now = Date.now();
    if (now - lastActionTimeRef.current < 350) return;
    lastActionTimeRef.current = now;

    console.log('[ECHO Command Sent]:', cmd);
    setStatus('THINKING', 'PROCESSING COMMAND');
    wsService.sendMessage(cmd);

    try {
      if (recognitionRef.current) recognitionRef.current.abort();
    } catch (e) {}
  };

  const scheduleCommandDispatch = (cmd, delay = 400) => {
    if (wakeOnlyTimerRef.current) clearTimeout(wakeOnlyTimerRef.current);
    if (pendingCommandTimerRef.current) clearTimeout(pendingCommandTimerRef.current);

    if (delay === 0) {
      dispatchCommand(cmd);
      return;
    }

    pendingCommandTimerRef.current = setTimeout(() => {
      dispatchCommand(cmd);
    }, delay);
  };

  // ─── Build High-Sensitivity Speech Recognition ────────────────────────────────
  const buildRecognition = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || 'en-US';
    rec.maxAlternatives = 5;

    rec.onstart = () => {
      isActiveRef.current = true;
    };

    rec.onresult = (event) => {
      const currentStatus = useEchoStore.getState().status;

      // Extract all transcript alternatives
      const alternatives = [];
      let isFinal = false;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) isFinal = true;

        for (let j = 0; j < result.length; j++) {
          const text = result[j].transcript.trim().toLowerCase();
          if (text && !alternatives.includes(text)) {
            alternatives.push(text);
          }
        }
      }

      if (!alternatives.length) return;
      const primaryText = alternatives[0];

      // ─── 1. BARGE-IN INTERRUPTION (While ECHO is speaking) ───────────────
      if (currentStatus === 'SPEAKING') {
        const matchedStop = alternatives.find(t => STOP_WORDS_REGEX.test(t));
        const matchedWake = alternatives.find(t => WAKE_WORD_REGEX.test(t));
        const targetPhrase = matchedStop || matchedWake;

        if (targetPhrase) {
          console.log('[Barge-In] Speech cut triggered by:', targetPhrase);
          wsService.stopSpeaking();

          // Extract any follow-up command spoken in same breath
          const followCmd = targetPhrase
            .replace(STOP_WORDS_REGEX, '')
            .replace(WAKE_PREFIX_CLEAN_REGEX, '')
            .trim();

          if (followCmd.length >= 2) {
            dispatchCommand(followCmd);
          } else {
            setStatus('IDLE');
          }
          return;
        }
        return;
      }

      // ─── 2. ACTIVE CONVERSATIONAL LISTENING (Follow-up Turn) ────────────────
      // If ECHO just said "Yes! I'm listening...", accept direct commands without repeating "Echo"
      if (currentStatus === 'LISTENING') {
        const cleanCmd = primaryText.replace(WAKE_PREFIX_CLEAN_REGEX, '').trim();
        if (cleanCmd.length >= 2 && !cleanCmd.includes('listening')) {
          scheduleCommandDispatch(cleanCmd, isFinal ? 0 : 450);
          return;
        }
      }

      // ─── 3. WAKE-WORD DETECTION ("Echo", "Hey Echo") ────────────────────────
      const wakeMatch = alternatives.find(t => WAKE_WORD_REGEX.test(t));
      if (!wakeMatch) return;

      // Bring window to foreground immediately
      if (window.electronAPI?.triggerWakeWord) {
        window.electronAPI.triggerWakeWord();
      }

      // Extract command after wake word
      const command = wakeMatch.replace(WAKE_PREFIX_CLEAN_REGEX, '').trim();

      if (command && command.length >= 2) {
        // User spoke full command right away: e.g. "Echo open chrome"
        setStatus('THINKING', 'LISTENING TO COMMAND...');
        scheduleCommandDispatch(command, isFinal ? 0 : 400);
      } else {
        // User just called "Echo!"
        setStatus('LISTENING', 'I AM LISTENING...');

        if (wakeOnlyTimerRef.current) clearTimeout(wakeOnlyTimerRef.current);
        wakeOnlyTimerRef.current = setTimeout(() => {
          const now = Date.now();
          if (now - lastActionTimeRef.current > 450) {
            lastActionTimeRef.current = now;
            console.log('[WakeWord] Standalone wake call detected ("Echo")');
            wsService.sendMessage('echo_alone');
          }
        }, 350);
      }
    };

    rec.onerror = (e) => {
      isActiveRef.current = false;
      if (e.error !== 'no-speech' && e.error !== 'aborted') {
        console.warn('[WakeWord Error]', e.error);
      }
      // If permission denied, wait before restarting to avoid rate limiting
      if (e.error === 'not-allowed') {
        if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
        restartTimerRef.current = setTimeout(() => {
          if (useEchoStore.getState().wakeWordActive) startListening();
        }, 3000);
      }
    };

    rec.onend = () => {
      isActiveRef.current = false;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      restartTimerRef.current = setTimeout(() => {
        if (useEchoStore.getState().wakeWordActive) {
          startListening();
        }
      }, 100);
    };

    return rec;
  };

  // ─── Start Recognition Safely ────────────────────────────────────────────────
  const startListening = () => {
    if (isActiveRef.current) return;
    const state = useEchoStore.getState();
    if (!state.wakeWordActive) return;

    if (!recognitionRef.current) {
      recognitionRef.current = buildRecognition();
    }
    if (!recognitionRef.current) return;

    try {
      recognitionRef.current.start();
      isActiveRef.current = true;
    } catch (e) {
      recognitionRef.current = buildRecognition();
      try {
        recognitionRef.current.start();
        isActiveRef.current = true;
      } catch (e2) {
        isActiveRef.current = false;
      }
    }
  };

  // ─── Main Effect: Activate / Deactivate ─────────────────────────────────────
  useEffect(() => {
    if (!wakeWordActive) {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (pendingCommandTimerRef.current) clearTimeout(pendingCommandTimerRef.current);
      if (wakeOnlyTimerRef.current) clearTimeout(wakeOnlyTimerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
        recognitionRef.current = null;
      }
      isActiveRef.current = false;
      return;
    }

    if (!('SpeechRecognition' in window) && !('webkitSpeechRecognition' in window)) {
      console.warn('[WakeWord] SpeechRecognition not supported in this browser.');
      return;
    }

    startListening();

    // 1-second heartbeat to ensure listener stays active
    heartbeatRef.current = setInterval(() => {
      const state = useEchoStore.getState();
      if (state.wakeWordActive && !isActiveRef.current) {
        startListening();
      }
    }, 1000);

    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (pendingCommandTimerRef.current) clearTimeout(pendingCommandTimerRef.current);
      if (wakeOnlyTimerRef.current) clearTimeout(wakeOnlyTimerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
        recognitionRef.current = null;
      }
      isActiveRef.current = false;
    };
  }, [wakeWordActive]);

  // ─── Ensure Continuous Listening Across Status Transitions ──────────────────
  useEffect(() => {
    if (wakeWordActive && status === 'IDLE' && !isActiveRef.current) {
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      restartTimerRef.current = setTimeout(() => {
        startListening();
      }, 100);
    }
  }, [status, wakeWordActive]);

  return null;
};
