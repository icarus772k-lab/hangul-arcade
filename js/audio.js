/**
 * Hangul Arcade — Korean Speech (TTS) & Tactile Arcade Sound Engine
 * Uses Web Speech API (ko-KR) + procedural Web Audio API (zero external audio files).
 */

class SoundEngine {
  constructor() {
    this.muted = false;
    this.slowMode = false;
    this.ctx = null;
    this.koreanVoice = null;
    this._initVoices();
  }

  _initVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      this.koreanVoice =
        voices.find((v) => v.lang === 'ko-KR' && /google|yuna|sora|natural/i.test(v.name)) ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('ko')) ||
        null;
    };
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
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
    if (this.muted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  setSlowMode(val) {
    this.slowMode = Boolean(val);
  }

  /**
   * Speak Korean text with native ko-KR pronunciation.
   */
  speakKorean(text, forceSlow = false) {
    if (this.muted || !text || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ko-KR';
      if (this.koreanVoice) utter.voice = this.koreanVoice;
      utter.rate = forceSlow || this.slowMode ? 0.68 : 0.94;
      utter.pitch = 1.0;
      window.speechSynthesis.speak(utter);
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
