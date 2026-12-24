/**
 * Hangul Arcade — Korean Speech (TTS) & Tactile Arcade Sound Engine
 * Uses Web Speech API (ko-KR) + procedural Web Audio API (zero external audio files).
 * Hardened for Android Chrome, Samsung Internet, iOS Safari, and desktop browsers.
 */

class SoundEngine {
  constructor() {
    this.muted = false;
    this.slowMode = false;
    this.ctx = null;
    this.koreanVoice = null;
    this._activeUtter = null;
    this._speakTimer = null;
    this._initVoices();
  }

  _pickKoreanVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const isKo = (v) => {
      const lang = String(v.lang || '').replace('_', '-').toLowerCase();
      return lang === 'ko-kr' || lang.startsWith('ko-') || lang === 'ko';
    };
    const koVoices = voices.filter(isKo);
    if (!koVoices.length) return null;

    // Prefer on-device local Korean voices first (far more reliable on Android Chrome & iframes)
    const localNatural = koVoices.find((v) => v.localService && /yuna|sora|natural|samsung|google/i.test(v.name));
    if (localNatural) return localNatural;
    const anyLocal = koVoices.find((v) => v.localService);
    if (anyLocal) return anyLocal;
    const named = koVoices.find((v) => /google|yuna|sora|natural|samsung/i.test(v.name));
    return named || koVoices[0];
  }

  _initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const refresh = () => {
      const found = this._pickKoreanVoice();
      if (found) this.koreanVoice = found;
    };
    refresh();
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    } catch {
      window.speechSynthesis.onvoiceschanged = refresh;
    }
  }

  _ensureAudioCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(val) {
    this.muted = Boolean(val);
    if (this.muted) {
      if (this._speakTimer) {
        clearTimeout(this._speakTimer);
        this._speakTimer = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    }
  }

  setSlowMode(val) {
    this.slowMode = Boolean(val);
  }

  /**
   * Speak Korean text with native ko-KR pronunciation.
   * Handles Android Chrome's async cancel() race, paused queue, GC bug, and lazy voice loading.
   */
  speakKorean(text, forceSlow = false) {
    if (this.muted || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    try {
      if (this._speakTimer) {
        clearTimeout(this._speakTimer);
        this._speakTimer = null;
      }

      // Lazily refresh Korean voice list (Android Chrome often populates voices only after user gesture)
      if (!this.koreanVoice) {
        this.koreanVoice = this._pickKoreanVoice();
      }

      const utter = new SpeechSynthesisUtterance(String(text));
      utter.lang = this.koreanVoice?.lang || 'ko-KR';
      if (this.koreanVoice) utter.voice = this.koreanVoice;
      utter.rate = forceSlow || this.slowMode ? 0.68 : 0.94;
      utter.pitch = 1.0;
      utter.volume = 1.0;

      // Retain strong reference until playback completes to prevent Chromium GC mid-utterance
      this._activeUtter = utter;
      const clearRef = () => {
        if (this._activeUtter === utter) this._activeUtter = null;
      };
      utter.onend = clearRef;
      utter.onerror = clearRef;

      const doSpeak = () => {
        try {
          if (synth.paused) synth.resume();
          synth.speak(utter);
        } catch {
          clearRef();
        }
      };

      // Android Chrome bug: calling cancel() + speak() synchronously drops the new utterance.
      // Only cancel when already speaking/pending, and defer speak slightly so cancel finishes first.
      if (synth.speaking || synth.pending) {
        synth.cancel();
        this._speakTimer = setTimeout(() => {
          this._speakTimer = null;
          doSpeak();
        }, 45);
      } else {
        doSpeak();
      }
    } catch {
      // Ignore speech synthesis errors on restricted browsers
    }
  }

  _tone(freq, duration = 0.08, type = 'triangle', volume = 0.14, delay = 0) {
    if (this.muted) return;
    const ctx = this._ensureAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playTap() {
    this._tone(420, 0.045, 'triangle', 0.09);
  }

  playCorrect(combo = 1) {
    const base = 523.25 * Math.pow(1.06, Math.min(combo - 1, 8));
    this._tone(base, 0.1, 'triangle', 0.14, 0);
    this._tone(base * 1.25, 0.14, 'triangle', 0.14, 0.06);
  }

  playWrong() {
    this._tone(210, 0.12, 'sawtooth', 0.08, 0);
    this._tone(165, 0.16, 'sawtooth', 0.07, 0.07);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this._tone(n, 0.16, 'triangle', 0.13, idx * 0.075));
  }
}

export const sound = new SoundEngine();
