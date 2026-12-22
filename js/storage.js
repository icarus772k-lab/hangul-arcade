/**
 * Hangul Arcade — Local Persistence, XP, Ranks, Streak & Learned Wordbook
 */

const STORAGE_KEY = 'hangul_arcade_v1';

export const RANKS = [
  { minXp: 0, title: 'Hangul Rookie', badge: '🌱' },
  { minXp: 150, title: 'Jamo Explorer', badge: '🧭' },
  { minXp: 400, title: 'Café Reader', badge: '☕' },
  { minXp: 850, title: 'Seoul Navigator', badge: '🚇' },
  { minXp: 1500, title: 'K-Culture Pro', badge: '🎤' },
  { minXp: 2600, title: 'Sejong Master', badge: '👑' },
];

export function getTodayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayUTC() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function defaultState() {
  return {
    xp: 0,
    streak: 0,
    lastPlayedDate: null,
    bestSpeedScore: 0,
    bestCraftStreak: 0,
    dailyWins: 0,
    dailyState: {}, // { 'YYYY-MM-DD': { guesses: [[jamo...]], status: 'playing'|'won'|'lost' } }
    wordbook: {}, // { '커피': { ko, rom, en, hits } }
    muted: false,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getRank(xp) {
  let current = RANKS[0];
  let next = RANKS[1] || null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  return { current, next };
}

export function recordActivity(state, xpGain = 0) {
  const today = getTodayUTC();
  const yesterday = getYesterdayUTC();

  if (state.lastPlayedDate !== today) {
    if (state.lastPlayedDate === yesterday) {
      state.streak = (state.streak || 0) + 1;
    } else {
      state.streak = 1;
    }
    state.lastPlayedDate = today;
  }

  state.xp = (state.xp || 0) + xpGain;
  saveState(state);
  return state;
}

export function addWordToBook(state, wordObj) {
  if (!wordObj || !wordObj.ko) return;
  const existing = state.wordbook[wordObj.ko];
  state.wordbook[wordObj.ko] = {
    ko: wordObj.ko,
    rom: wordObj.rom,
    en: wordObj.en,
    hits: (existing?.hits || 0) + 1,
  };
  saveState(state);
}
