import { SITE_CONFIG } from './config.js';
import {
  HANGUL_GUIDE,
  JAMO_ROMAN,
  QWERTY_TO_JAMO,
  assembleJamo,
  decomposeWord,
  isVowel,
} from './hangul.js';
import { CRAFT_PUZZLES, DAILY_WORDS, SPEED_READ_WORDS } from './words.js';
import { sound } from './audio.js';
import {
  ensureLocalhostOrigin,
  getRank,
  getSafeDisplayName,
  getStandaloneUrl,
  getTodayUTC,
  getYesterdayUTC,
  isEmbeddedIframe,
  persistDailyPlay,
  persistWordbookEntry,
  signInWithGoogle,
  signOutUser,
  subscribeToLeaderboard,
  subscribeToUserData,
  syncProfileAndLeaderboard,
  watchAuth,
} from './firebase.js';

// Redirect 127.0.0.1 -> localhost immediately if running locally
ensureLocalhostOrigin();

// ============================================================================
// App State (Cloud-Backed via Firestore when Signed In; Ephemeral Session Before Sign-In)
// ============================================================================
let currentUser = null;
let unsubUserData = null;

const progress = {
  xp: 0,
  streak: 0,
  lastPlayedDate: null,
  bestSpeedScore: 0,
  bestCraftStreak: 0,
  dailyWins: 0,
  wordbook: {}, // { '커피': { ko, rom, en, hits } }
  hasUnsavedSessionProgress: false,
};

let leaderboardEntries = [];
let leaderboardSort = 'xp'; // 'xp' | 'bestSpeedScore'
let activeMode = 'speed'; // 'speed' | 'craft' | 'daily' | 'rankings'
let toastTimer = null;

const $ = (id) => document.getElementById(id);

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showToast(msg, duration = 2400) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

function getShareSiteUrl() {
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname.endsWith('.cloud.run') || window.location.hostname.endsWith('.run.app'))
  ) {
    return window.location.origin;
  }
  return SITE_CONFIG.siteUrl;
}

async function copyOrShare(text, title = SITE_CONFIG.brandName) {
  try {
    if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
      await navigator.share({ title, text });
      showToast('Shared!');
      return;
    }
  } catch {
    // Fall through to clipboard
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied result to clipboard! Paste anywhere to challenge friends.');
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast('Copied result to clipboard!');
  }
}

// ============================================================================
// Progress Mutations + Cloud Sync
// ============================================================================
function applyStreakAndXp(xpGain) {
  const today = getTodayUTC();
  const yesterday = getYesterdayUTC();
  if (progress.lastPlayedDate !== today) {
    progress.streak = progress.lastPlayedDate === yesterday ? (progress.streak || 0) + 1 : 1;
    progress.lastPlayedDate = today;
  }
  progress.xp = (progress.xp || 0) + xpGain;
}

async function commitProgress(xpGain = 0) {
  applyStreakAndXp(xpGain);
  if (currentUser) {
    try {
      await syncProfileAndLeaderboard(currentUser, progress);
      progress.hasUnsavedSessionProgress = false;
    } catch {
      showToast('Could not sync score right now. Please try again.');
    }
  } else {
    progress.hasUnsavedSessionProgress = true;
  }
  renderHeaderStats();
  updateSavePrompts();
}

async function collectWord(wordObj) {
  if (!wordObj?.ko) return;
  const existing = progress.wordbook[wordObj.ko];
  const nextHits = (existing?.hits || 0) + 1;
  progress.wordbook[wordObj.ko] = {
    ko: wordObj.ko,
    rom: wordObj.rom,
    en: wordObj.en,
    hits: nextHits,
  };
  if (currentUser) {
    try {
      await persistWordbookEntry(currentUser, wordObj, nextHits);
    } catch {
      // Logged via structured FirestoreErrorInfo
    }
  } else {
    progress.hasUnsavedSessionProgress = true;
  }
  renderHeaderStats();
}

// Flush current session's unsaved scores/words/daily play to Firestore right after sign-in
async function flushSessionProgressToCloud(user, existingCloudProfile) {
  const today = getTodayUTC();
  const merged = {
    xp: (existingCloudProfile?.xp || 0) + (progress.hasUnsavedSessionProgress ? progress.xp : 0),
    streak: Math.max(existingCloudProfile?.streak || 0, progress.streak || (progress.hasUnsavedSessionProgress ? 1 : 0)),
    lastPlayedDate: progress.lastPlayedDate || existingCloudProfile?.lastPlayedDate || today,
    bestSpeedScore: Math.max(existingCloudProfile?.bestSpeedScore || 0, progress.bestSpeedScore || 0),
    bestCraftStreak: Math.max(existingCloudProfile?.bestCraftStreak || 0, progress.bestCraftStreak || 0),
    dailyWins: Math.max(existingCloudProfile?.dailyWins || 0, progress.dailyWins || 0),
  };

  if (progress.hasUnsavedSessionProgress || !existingCloudProfile) {
    Object.assign(progress, merged);
    await syncProfileAndLeaderboard(user, progress);

    const wordsToSave = Object.values(progress.wordbook);
    for (const w of wordsToSave) {
      await persistWordbookEntry(user, w, w.hits);
    }

    if (!daily.isBonus && daily.guesses.length > 0) {
      await persistDailyPlay(user, daily.dateKey, daily.targetWord.ko, daily.guesses, daily.status);
    }

    progress.hasUnsavedSessionProgress = false;
    showToast('Progress saved & synced to Global Rankings!');
  }
}

async function triggerGoogleSignInAndSave() {
  if (currentUser) {
    await commitProgress(0);
    showToast('Your progress is saved!');
    return;
  }

  const fallbackBanner = $('auth-fallback-banner');
  const standaloneLink = $('auth-standalone-link');
  standaloneLink.href = getStandaloneUrl();

  if (isEmbeddedIframe()) {
    fallbackBanner.classList.remove('hidden');
  }

  const res = await signInWithGoogle();
  if (res.user) {
    fallbackBanner.classList.add('hidden');
    showToast(`Welcome, ${getSafeDisplayName(res.user)}!`);
  } else if (res.needsStandaloneBrowser) {
    fallbackBanner.classList.remove('hidden');
    if (res.errorCode === 'auth/unauthorized-domain') {
      $('auth-fallback-msg').textContent =
        'Sign-in is still activating on this domain (may take up to 60 seconds). Reload or open in a standalone browser tab to sign in with Google.';
    }
  } else if (res.errorMessage) {
    showToast('Sign-in cancelled or failed. Please try again.');
  }
}

// ============================================================================
// Header, Rank, Auth UI, Resources & Modals
// ============================================================================
function renderHeaderStats() {
  $('stat-streak').textContent = String(progress.streak || 0);
  $('stat-xp').textContent = `${progress.xp || 0} XP`;

  const { current, next } = getRank(progress.xp || 0);
  $('stat-rank-chip').textContent = `${current.badge} ${current.title}`;
  $('wordbook-count').textContent = String(Object.keys(progress.wordbook || {}).length);
  $('speed-best-label').textContent = String(progress.bestSpeedScore || 0);

  const pct = next
    ? Math.min(100, Math.round(((progress.xp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100;
  $('rank-bar-fill').style.width = `${pct}%`;
  $('rank-progressbar').setAttribute('aria-valuenow', String(pct));
  $('rank-progress-label').textContent = next
    ? `${progress.xp} / ${next.minXp} XP → ${next.title}`
    : `${current.badge} Max Rank Achieved!`;

  const soundBtn = $('btn-toggle-sound');
  $('sound-icon').textContent = sound.muted ? '🔇' : '🔊';
  soundBtn.classList.toggle('muted', sound.muted);

  // Auth Controls
  const signInBtn = $('btn-google-signin');
  const userPill = $('user-signed-in-pill');
  if (currentUser) {
    const name = getSafeDisplayName(currentUser);
    signInBtn.classList.add('hidden');
    userPill.classList.remove('hidden');
    $('user-display-name').textContent = name.split(' ')[0].slice(0, 14);
    $('user-avatar-initial').textContent = name.charAt(0).toUpperCase();
  } else {
    signInBtn.classList.remove('hidden');
    userPill.classList.add('hidden');
  }
}

function updateSavePrompts() {
  const showGuestPrompts = !currentUser;
  $('speed-save-prompt').classList.toggle('hidden', !showGuestPrompts);
  $('craft-save-prompt').classList.toggle('hidden', !(showGuestPrompts && craft.solved));
  $('daily-save-prompt').classList.toggle('hidden', !(showGuestPrompts && daily.status !== 'playing'));
  $('rankings-save-prompt').classList.toggle('hidden', !showGuestPrompts);
}

function renderResources() {
  const strip = $('resource-strip');
  const m = SITE_CONFIG.monetization;
  $('footer-support-link').href = m.supportUrl;

  if (!m.showResourceCard) {
    strip.classList.add('hidden');
    return;
  }

  strip.innerHTML = `
    <a class="resource-card" href="${m.affiliateTutor.url}" target="_blank" rel="noopener noreferrer">
      <div>
        <span class="resource-badge">${m.affiliateTutor.badge}</span>
        <strong>${m.affiliateTutor.label}</strong>
        <span>${m.affiliateTutor.sublabel}</span>
      </div>
      <span aria-hidden="true" style="font-size: 20px;">→</span>
    </a>
    <a class="resource-card" href="${m.cheatSheetProduct.url}" target="_blank" rel="noopener noreferrer">
      <div>
        <span class="resource-badge">${m.cheatSheetProduct.badge}</span>
        <strong>${m.cheatSheetProduct.label}</strong>
        <span>${m.cheatSheetProduct.sublabel}</span>
      </div>
      <span aria-hidden="true" style="font-size: 20px;">→</span>
    </a>
  `;
}

function renderGuideModal() {
  const body = $('guide-modal-body');
  const sections = [
    { title: '14 Basic Consonants (자음)', items: HANGUL_GUIDE.basicConsonants },
    { title: '10 Basic Vowels (모음)', items: HANGUL_GUIDE.basicVowels },
    { title: '5 Tense / Double Consonants (쌍자음)', items: HANGUL_GUIDE.doubleConsonants },
    { title: '7 Common Compound Vowels (복합모음)', items: HANGUL_GUIDE.compoundVowels },
  ];

  body.innerHTML = sections
    .map(
      (sec) => `
      <h3 class="guide-section-title">${sec.title}</h3>
      <div class="guide-grid">
        ${sec.items
          .map(
            (item) => `
          <button type="button" class="guide-tile" data-speak="${item.sample}">
            <div class="guide-tile-top">
              <span class="guide-jamo">${item.jamo}</span>
              <span class="guide-rom">${item.rom}</span>
            </div>
            <div class="guide-mnemonic">${item.mnemonic}</div>
          </button>
        `
          )
          .join('')}
      </div>
    `
    )
    .join('');

  body.querySelectorAll('.guide-tile').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playTap();
      sound.speakKorean(btn.dataset.speak);
    });
  });
}

function renderWordbookModal() {
  const body = $('words-modal-body');
  const entries = Object.values(progress.wordbook || {}).sort((a, b) => b.hits - a.hits);

  if (entries.length === 0) {
    body.innerHTML = `
      <div style="text-align:center; padding: 36px 16px; color: var(--ink-secondary);">
        <div style="font-size: 36px; margin-bottom: 10px;">📚</div>
        <strong>No words collected yet!</strong>
        <p style="font-size: 13px; margin-top: 6px;">Play Speed Read, Syllable Craft, or Daily K-Word to build your personal Korean vocabulary book.</p>
      </div>
    `;
    return;
  }

  const syncNote = currentUser
    ? ''
    : `<div class="save-prompt-bar" style="margin-top:0; margin-bottom:14px;">
         <div><strong>Sync your Wordbook</strong><span>Sign in with Google so these ${entries.length} words stay saved.</span></div>
         <button type="button" class="btn-teal" id="modal-wordbook-signin">Sign in &amp; Save</button>
       </div>`;

  body.innerHTML = `
    ${syncNote}
    <div class="review-list" style="max-height: 52vh; margin: 0;">
      ${entries
        .map(
          (w) => `
        <div class="review-item">
          <div class="review-item-left">
            <span class="review-kr">${w.ko}</span>
            <span class="review-rom">${w.rom}</span>
            <span class="review-en">${w.en}</span>
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="review-tag ok">×${w.hits}</span>
            <button type="button" class="speak-btn" data-speak="${w.ko}">🔊</button>
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;

  body.querySelectorAll('[data-speak]').forEach((btn) => {
    btn.addEventListener('click', () => sound.speakKorean(btn.dataset.speak));
  });
  const modalSignIn = $('modal-wordbook-signin');
  if (modalSignIn) {
    modalSignIn.addEventListener('click', () => {
      closeAllModals();
      triggerGoogleSignInAndSave();
    });
  }
}

function openModal(id) {
  if (id === 'modal-words') renderWordbookModal();
  $(id).classList.add('open');
}

function closeAllModals() {
  document.querySelectorAll('.modal-backdrop.open').forEach((el) => el.classList.remove('open'));
}

// ============================================================================
// Mode Switching
// ============================================================================
function switchMode(mode) {
  activeMode = mode;
  document.querySelectorAll('.mode-tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });
  document.querySelectorAll('.panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `panel-${mode}`);
  });
  if (mode !== 'speed' && speed.running) {
    stopSpeedTimer();
    speed.running = false;
    $('speed-play').classList.add('hidden');
    $('speed-start').classList.remove('hidden');
  }
  updateSavePrompts();
}

// ============================================================================
// MODE 1: SPEED READ (60-Second Arcade Rush)
// ============================================================================
const speed = {
  track: 'loanwords',
  running: false,
  timerId: null,
  timeLeft: 60,
  totalTime: 60,
  score: 0,
  combo: 0,
  maxCombo: 0,
  correctCount: 0,
  totalCount: 0,
  currentWord: null,
  choices: [],
  locked: false,
  history: [],
  queue: [],
};

const TRACK_PREVIEWS = {
  loanwords: { ko: '커피', en: 'Coffee', rom: 'keo-pi · ㅋㅓ + ㅍㅣ' },
  menu: { ko: '김치', en: 'Kimchi', rom: 'gim-chi · ㄱㅣㅁ + ㅊㅣ' },
  kculture: { ko: '사랑', en: 'Love', rom: 'sa-rang · ㅅㅏ + ㄹㅏㅇ' },
  all: { ko: '서울', en: 'Seoul', rom: 'seo-ul · All 74 words mixed!' },
};

function getSpeedPool(track) {
  if (track === 'all') return SPEED_READ_WORDS;
  return SPEED_READ_WORDS.filter((w) => w.track === track);
}

function updateTrackPreview() {
  const p = TRACK_PREVIEWS[speed.track];
  const box = document.querySelector('.speed-start-preview');
  const showRom = $('toggle-speed-rom-start') ? $('toggle-speed-rom-start').checked : true;
  box.querySelector('.preview-kr').textContent = p.ko;
  box.querySelector('.preview-en strong').textContent = p.en;
  box.querySelector('.preview-en span').textContent = showRom ? p.rom : 'Pure Hangul mode (romanization hidden)';
}

function stopSpeedTimer() {
  if (speed.timerId) {
    clearInterval(speed.timerId);
    speed.timerId = null;
  }
}

function startSpeedGame() {
  stopSpeedTimer();
  speed.running = true;
  speed.timeLeft = 60;
  speed.totalTime = 60;
  speed.score = 0;
  speed.combo = 0;
  speed.maxCombo = 0;
  speed.correctCount = 0;
  speed.totalCount = 0;
  speed.history = [];
  speed.queue = shuffle(getSpeedPool(speed.track));
  speed.locked = false;

  $('speed-start').classList.add('hidden');
  $('speed-summary').classList.add('hidden');
  $('speed-play').classList.remove('hidden');

  updateSpeedHud();
  nextSpeedQuestion();

  speed.timerId = setInterval(() => {
    speed.timeLeft = Math.max(0, speed.timeLeft - 1);
    updateSpeedHud();
    if (speed.timeLeft <= 0) {
      finishSpeedGame();
    }
  }, 1000);
}

function updateSpeedHud() {
  $('speed-timer').textContent = String(speed.timeLeft);
  $('speed-score').textContent = String(speed.score);
  $('speed-combo').textContent = String(speed.combo);
  $('speed-combo-box').classList.toggle('combo-hot', speed.combo >= 3);

  const pct = Math.min(100, (speed.timeLeft / speed.totalTime) * 100);
  const bar = $('speed-timer-bar');
  bar.style.width = `${pct}%`;
  bar.classList.toggle('urgent', speed.timeLeft <= 10);
}

function nextSpeedQuestion() {
  if (speed.queue.length === 0) {
    speed.queue = shuffle(getSpeedPool(speed.track));
  }
  const word = speed.queue.pop();
  speed.currentWord = word;
  speed.locked = false;

  const pool = getSpeedPool(speed.track).filter((w) => w.ko !== word.ko);
  const distractors = shuffle(pool).slice(0, 3);
  speed.choices = shuffle([word, ...distractors]);

  $('speed-word').textContent = word.ko;
  const showRom = $('toggle-speed-rom').checked;
  $('speed-rom').textContent = word.rom;
  $('speed-rom').classList.toggle('hidden', !showRom);
  $('speed-feedback').textContent = '';

  const grid = $('speed-choices');
  grid.innerHTML = speed.choices
    .map(
      (c, idx) => `
      <button type="button" class="choice-btn" data-index="${idx}">
        <span class="choice-key">${idx + 1}</span>
        <span>${c.en}</span>
      </button>
    `
    )
    .join('');

  grid.querySelectorAll('.choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleSpeedAnswer(Number(btn.dataset.index)));
  });

  sound.speakKorean(word.ko);
}

function handleSpeedAnswer(index) {
  if (!speed.running || speed.locked) return;
  speed.locked = true;

  const chosen = speed.choices[index];
  const correct = speed.currentWord;
  const buttons = $('speed-choices').querySelectorAll('.choice-btn');
  buttons.forEach((b) => (b.disabled = true));

  speed.totalCount++;
  const isRight = chosen.ko === correct.ko;

  if (isRight) {
    speed.correctCount++;
    speed.combo++;
    speed.maxCombo = Math.max(speed.maxCombo, speed.combo);
    const pts = 10 + Math.min(speed.combo * 2, 20);
    speed.score += pts;
    buttons[index].classList.add('correct');
    sound.playCorrect(speed.combo);
    collectWord(correct);

    let feedback = `✓ ${correct.ko} (${correct.rom}) = ${correct.en} (+${pts})`;
    if (speed.combo > 0 && speed.combo % 5 === 0) {
      speed.timeLeft = Math.min(speed.totalTime, speed.timeLeft + 3);
      feedback = `🔥 ${speed.combo}x Combo! +3s Bonus Time!`;
      showToast(`⚡ ${speed.combo}x Combo! +3s Bonus!`);
    }
    $('speed-feedback').textContent = feedback;
    speed.history.push({ word: correct, ok: true });
  } else {
    speed.combo = 0;
    buttons[index].classList.add('wrong');
    const rightIdx = speed.choices.findIndex((c) => c.ko === correct.ko);
    if (rightIdx >= 0) buttons[rightIdx].classList.add('correct');
    sound.playWrong();
    $('speed-feedback').textContent = `✗ ${correct.ko} (${correct.rom}) means "${correct.en}" — ${correct.tip}`;
    speed.history.push({ word: correct, ok: false });
  }

  updateSpeedHud();

  setTimeout(() => {
    if (speed.running) nextSpeedQuestion();
  }, isRight ? 480 : 1050);
}

async function finishSpeedGame() {
  stopSpeedTimer();
  speed.running = false;
  sound.playWin();

  const acc = speed.totalCount > 0 ? Math.round((speed.correctCount / speed.totalCount) * 100) : 0;
  const xpEarned = Math.max(10, Math.round(speed.score / 3));
  if (speed.score > (progress.bestSpeedScore || 0)) {
    progress.bestSpeedScore = speed.score;
  }

  $('speed-play').classList.add('hidden');
  $('speed-summary').classList.remove('hidden');

  $('summary-headline').textContent =
    speed.score >= 150 ? '🏆 Incredible Seoul Reader!' : speed.score >= 80 ? '⚡ Awesome Speed Run!' : '👏 Nice Warm-Up!';
  const wordLabel = speed.correctCount === 1 ? 'word' : 'words';
  $('summary-subline').textContent = `You read ${speed.correctCount} Korean ${wordLabel} and earned +${xpEarned} XP.`;
  $('summary-score').textContent = String(speed.score);
  $('summary-accuracy').textContent = `${acc}%`;
  $('summary-best-combo').textContent = `${speed.maxCombo}x`;

  const list = $('summary-review-list');
  if (speed.history.length === 0) {
    list.innerHTML = `<div class="review-item" style="justify-content:center; color:var(--ink-muted);">No words answered this round.</div>`;
  } else {
    list.innerHTML = speed.history
      .map(
        (h) => `
      <div class="review-item">
        <div class="review-item-left">
          <span class="review-kr">${h.word.ko}</span>
          <span class="review-rom">${h.word.rom}</span>
          <span class="review-en">${h.word.en}</span>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="review-tag ${h.ok ? 'ok' : 'miss'}">${h.ok ? 'Correct' : 'Missed'}</span>
          <button type="button" class="speak-btn" data-speak="${h.word.ko}">🔊</button>
        </div>
      </div>
    `
      )
      .join('');
    list.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => sound.speakKorean(btn.dataset.speak));
    });
  }

  await commitProgress(xpEarned);
}

// ============================================================================
// MODE 2: SYLLABLE CRAFT (Jamo Block Builder)
// ============================================================================
const craft = {
  tier: 1,
  streak: 0,
  queue: [],
  current: null,
  targetJamo: [],
  bankTiles: [],
  placed: [],
  solved: false,
};

const DISTRACTOR_CONSONANTS = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅍ', 'ㅎ'];
const DISTRACTOR_VOWELS = ['ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ', 'ㅐ', 'ㅕ'];

function loadCraftPuzzle() {
  const pool = CRAFT_PUZZLES.filter((p) => p.tier === craft.tier);
  if (craft.queue.length === 0) {
    craft.queue = shuffle(pool);
  }
  const puzzle = craft.queue.pop();
  craft.current = puzzle;
  craft.targetJamo = decomposeWord(puzzle.ko);
  craft.placed = [];
  craft.solved = false;

  const needed = [...craft.targetJamo];
  const extraConsonants = shuffle(DISTRACTOR_CONSONANTS.filter((c) => !needed.includes(c))).slice(0, 2);
  const extraVowels = shuffle(DISTRACTOR_VOWELS.filter((v) => !needed.includes(v))).slice(0, 2);
  const combined = shuffle([...needed, ...extraConsonants, ...extraVowels]);

  craft.bankTiles = combined.map((jamo, idx) => ({ id: idx, jamo, used: false }));

  $('craft-target-en').textContent = puzzle.en;
  $('craft-target-rom').textContent = puzzle.rom;
  $('craft-streak').textContent = String(craft.streak);
  $('craft-feedback').textContent = '';
  $('btn-craft-check').classList.remove('hidden');
  $('btn-craft-next').classList.add('hidden');

  updateSavePrompts();
  renderCraftBoard();
}

function renderCraftBoard() {
  const preview = $('craft-preview');
  const assembled = assembleJamo(craft.placed.map((p) => p.jamo));

  preview.classList.remove('empty', 'solved', 'wrong');
  if (craft.placed.length === 0) {
    preview.textContent = 'Tap tiles below';
    preview.classList.add('empty');
  } else {
    preview.textContent = assembled;
    if (craft.solved) preview.classList.add('solved');
  }

  const slotsEl = $('craft-slots');
  slotsEl.innerHTML = craft.targetJamo
    .map((expected, idx) => {
      const item = craft.placed[idx];
      const role = isVowel(expected) ? 'V' : 'C';
      return `
        <button type="button" class="jamo-slot ${item ? 'filled' : ''} ${item?.hinted ? 'hinted' : ''}" data-slot="${idx}" title="Click to remove">
          <span>${item ? item.jamo : ''}</span>
          <span class="jamo-slot-role">${item ? (JAMO_ROMAN[item.jamo] || role) : role}</span>
        </button>
      `;
    })
    .join('');

  slotsEl.querySelectorAll('.jamo-slot.filled').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (craft.solved) return;
      const slotIdx = Number(btn.dataset.slot);
      const removed = craft.placed.splice(slotIdx, 1)[0];
      const tile = craft.bankTiles.find((t) => t.id === removed.tileId);
      if (tile) tile.used = false;
      sound.playTap();
      renderCraftBoard();
    });
  });

  const bankEl = $('craft-bank');
  bankEl.innerHTML = craft.bankTiles
    .map(
      (tile) => `
      <button type="button" class="jamo-tile ${isVowel(tile.jamo) ? 'vowel-tile' : ''} ${tile.used ? 'used' : ''}" data-tile-id="${tile.id}" ${tile.used || craft.solved ? 'disabled' : ''}>
        <span class="jamo-tile-char">${tile.jamo}</span>
        <span class="jamo-tile-rom">${JAMO_ROMAN[tile.jamo] || ''}</span>
      </button>
    `
    )
    .join('');

  bankEl.querySelectorAll('.jamo-tile').forEach((btn) => {
    btn.addEventListener('click', () => placeCraftTile(Number(btn.dataset.tileId)));
  });
}

function placeCraftTile(tileId) {
  if (craft.solved || craft.placed.length >= craft.targetJamo.length) return;
  const tile = craft.bankTiles.find((t) => t.id === tileId);
  if (!tile || tile.used) return;
  tile.used = true;
  craft.placed.push({ tileId: tile.id, jamo: tile.jamo, hinted: false });
  sound.playTap();
  renderCraftBoard();
}

function undoCraftTile() {
  if (craft.solved || craft.placed.length === 0) return;
  const last = craft.placed.pop();
  const tile = craft.bankTiles.find((t) => t.id === last.tileId);
  if (tile) tile.used = false;
  sound.playTap();
  renderCraftBoard();
}

function giveCraftHint() {
  if (craft.solved) return;
  let idx = 0;
  while (idx < craft.placed.length && craft.placed[idx].jamo === craft.targetJamo[idx]) {
    idx++;
  }
  if (idx >= craft.targetJamo.length) return;

  while (craft.placed.length > idx) {
    const removed = craft.placed.pop();
    const t = craft.bankTiles.find((x) => x.id === removed.tileId);
    if (t) t.used = false;
  }

  const wantedJamo = craft.targetJamo[idx];
  const matchTile = craft.bankTiles.find((t) => !t.used && t.jamo === wantedJamo);
  if (matchTile) {
    matchTile.used = true;
    craft.placed.push({ tileId: matchTile.id, jamo: matchTile.jamo, hinted: true });
    sound.playTap();
    $('craft-feedback').textContent = `💡 Hint placed "${wantedJamo}" (${JAMO_ROMAN[wantedJamo] || ''}) — Blueprint: ${craft.current.hint}`;
    renderCraftBoard();
  }
}

async function checkCraftAnswer() {
  if (craft.solved) return;
  const assembled = assembleJamo(craft.placed.map((p) => p.jamo));
  if (assembled === craft.current.ko) {
    craft.solved = true;
    craft.streak++;
    if (craft.streak > (progress.bestCraftStreak || 0)) {
      progress.bestCraftStreak = craft.streak;
    }

    sound.playCorrect(craft.streak);
    setTimeout(() => sound.speakKorean(craft.current.ko), 160);

    $('craft-streak').textContent = String(craft.streak);
    $('craft-feedback').textContent = `✓ Spot on! ${craft.current.ko} (${craft.current.rom}) — +20 XP`;
    $('btn-craft-check').classList.add('hidden');
    $('btn-craft-next').classList.remove('hidden');
    renderCraftBoard();

    await collectWord(craft.current);
    await commitProgress(20);
  } else {
    craft.streak = 0;
    $('craft-streak').textContent = '0';
    sound.playWrong();
    const preview = $('craft-preview');
    preview.classList.remove('wrong');
    void preview.offsetWidth;
    preview.classList.add('wrong');
    $('craft-feedback').textContent = `Not quite yet ("${assembled || 'empty'}"). Try tapping 💡 Hint or rearranging your tiles!`;
  }
}

// ============================================================================
// MODE 3: DAILY K-WORD (5-Jamo Hangul Wordle)
// ============================================================================
const EPOCH_UTC = Date.UTC(2026, 11, 22);
const MAX_DAILY_ROWS = 6;
const DAILY_LEN = 5;

const KEYBOARD_BASE = [
  ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'],
  ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅎ', 'ㅗ', 'ㅓ', 'ㅏ', 'ㅣ'],
  ['SHIFT', 'ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ', 'BACK'],
];

const SHIFT_MAP = {
  'ㅂ': 'ㅃ',
  'ㅈ': 'ㅉ',
  'ㄷ': 'ㄸ',
  'ㄱ': 'ㄲ',
  'ㅅ': 'ㅆ',
};

const daily = {
  isBonus: false,
  puzzleNum: 1,
  dateKey: getTodayUTC(),
  targetWord: null,
  targetJamo: [],
  guesses: [],
  currentInput: [],
  status: 'playing',
  shiftActive: false,
};

function getDailyPuzzleInfo() {
  const now = new Date();
  const todayUTC = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dayOffset = Math.max(0, Math.floor((todayUTC - EPOCH_UTC) / 86400000));
  const idx = dayOffset % DAILY_WORDS.length;
  return {
    puzzleNum: dayOffset + 1,
    dateKey: getTodayUTC(),
    word: DAILY_WORDS[idx],
  };
}

function initDailyPuzzle(bonus = false, cloudRecord = null) {
  daily.isBonus = bonus;
  daily.shiftActive = false;
  daily.currentInput = [];

  if (!bonus) {
    const info = getDailyPuzzleInfo();
    daily.puzzleNum = info.puzzleNum;
    daily.dateKey = info.dateKey;
    daily.targetWord = info.word;
    daily.targetJamo = decomposeWord(info.word.ko);

    if (cloudRecord && cloudRecord.dateKey === info.dateKey) {
      try {
        daily.guesses = JSON.parse(cloudRecord.guessesJson || '[]');
      } catch {
        daily.guesses = [];
      }
      daily.status = cloudRecord.status || 'playing';
    } else if (!cloudRecord && daily.guesses.length === 0) {
      daily.status = 'playing';
    }

    $('daily-badge').textContent = `Daily K-Word #${daily.puzzleNum}`;
    $('btn-daily-bonus').classList.toggle('hidden', daily.status === 'playing');
  } else {
    const candidates = DAILY_WORDS.filter((w) => w.ko !== daily.targetWord?.ko);
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    daily.targetWord = pick;
    daily.targetJamo = decomposeWord(pick.ko);
    daily.guesses = [];
    daily.status = 'playing';
    $('daily-badge').textContent = '🎲 Bonus Practice';
    $('btn-daily-bonus').classList.remove('hidden');
  }

  $('tab-daily').querySelector('.mode-badge').textContent = `Daily #${getDailyPuzzleInfo().puzzleNum}`;
  renderDailyAll();
  updateSavePrompts();
}

function evaluateGuess(guessArr, targetArr) {
  const result = Array(DAILY_LEN).fill('absent');
  const remaining = [...targetArr];

  for (let i = 0; i < DAILY_LEN; i++) {
    if (guessArr[i] === targetArr[i]) {
      result[i] = 'correct';
      remaining[i] = null;
    }
  }
  for (let i = 0; i < DAILY_LEN; i++) {
    if (result[i] === 'correct') continue;
    const foundIdx = remaining.indexOf(guessArr[i]);
    if (foundIdx !== -1) {
      result[i] = 'present';
      remaining[foundIdx] = null;
    }
  }
  return result;
}

function getKeyboardStates() {
  const priority = { absent: 1, present: 2, correct: 3 };
  const map = {};
  for (const g of daily.guesses) {
    const evals = evaluateGuess(g, daily.targetJamo);
    g.forEach((ch, idx) => {
      const nextState = evals[idx];
      if (!map[ch] || priority[nextState] > priority[map[ch]]) {
        map[ch] = nextState;
      }
    });
  }
  return map;
}

function renderDailyAll() {
  const showClue = $('toggle-daily-clue').checked;
  $('daily-clue-cat').textContent = daily.targetWord.cat;
  $('daily-clue-text').textContent = showClue
    ? daily.targetWord.clue
    : 'Hard Mode active — clue hidden! (5 Hangul letters)';
  $('btn-daily-speak').classList.toggle('hidden', daily.status === 'playing');

  const previewText = daily.currentInput.length > 0 ? assembleJamo(daily.currentInput) : '—';
  $('daily-live-preview').textContent = previewText;

  const grid = $('daily-grid');
  let gridHtml = '';
  for (let r = 0; r < MAX_DAILY_ROWS; r++) {
    const isSubmitted = r < daily.guesses.length;
    const isCurrent = r === daily.guesses.length && daily.status === 'playing';
    const rowData = isSubmitted ? daily.guesses[r] : isCurrent ? daily.currentInput : [];
    const evals = isSubmitted ? evaluateGuess(rowData, daily.targetJamo) : [];

    gridHtml += `<div class="daily-row" id="daily-row-${r}">`;
    for (let c = 0; c < DAILY_LEN; c++) {
      const ch = rowData[c] || '';
      const cls = isSubmitted ? evals[c] : ch ? 'filled' : '';
      gridHtml += `<div class="daily-cell ${cls}">${ch}</div>`;
    }
    gridHtml += `</div>`;
  }
  grid.innerHTML = gridHtml;

  const keyStates = getKeyboardStates();
  const kb = $('daily-keyboard');
  kb.innerHTML =
    KEYBOARD_BASE.map(
      (row) => `
      <div class="kb-row">
        ${row
          .map((rawKey) => {
            if (rawKey === 'SHIFT') {
              return `<button type="button" class="kb-key wide ${daily.shiftActive ? 'enter-key' : ''}" data-kb="SHIFT">${daily.shiftActive ? '⇧ ㄲㄸㅃ' : '⇧ Tense'}</button>`;
            }
            if (rawKey === 'BACK') {
              return `<button type="button" class="kb-key wide" data-kb="BACK">⌫</button>`;
            }
            const displayKey = daily.shiftActive && SHIFT_MAP[rawKey] ? SHIFT_MAP[rawKey] : rawKey;
            const st = keyStates[displayKey] || '';
            return `
              <button type="button" class="kb-key ${st}" data-kb="${displayKey}">
                <span class="kb-key-kr">${displayKey}</span>
                <span class="kb-key-rom">${JAMO_ROMAN[displayKey] || ''}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `
    ).join('') +
    `
    <div class="kb-row">
      <button type="button" class="kb-key wide enter-key" style="max-width: 240px;" data-kb="ENTER">
        ↵ Submit 5-Letter Word
      </button>
    </div>
  `;

  kb.querySelectorAll('[data-kb]').forEach((btn) => {
    btn.addEventListener('click', () => handleDailyKey(btn.dataset.kb));
  });

  const banner = $('daily-result-banner');
  if (daily.status !== 'playing') {
    banner.classList.remove('hidden');
    $('daily-result-kr').textContent = daily.targetWord.ko;
    $('daily-result-en').textContent =
      daily.status === 'won'
        ? `🎉 ${daily.targetWord.en} — Solved in ${daily.guesses.length}/${MAX_DAILY_ROWS}!`
        : `Answer: ${daily.targetWord.en}`;
    $('daily-result-rom').textContent = `${daily.targetWord.rom} · ${daily.targetJamo.join(' ')}`;
  } else {
    banner.classList.add('hidden');
  }
}

async function handleDailyKey(key) {
  if (daily.status !== 'playing') return;

  if (key === 'SHIFT') {
    daily.shiftActive = !daily.shiftActive;
    sound.playTap();
    renderDailyAll();
    return;
  }

  if (key === 'BACK') {
    if (daily.currentInput.length > 0) {
      daily.currentInput.pop();
      sound.playTap();
      renderDailyAll();
    }
    return;
  }

  if (key === 'ENTER') {
    if (daily.currentInput.length < DAILY_LEN) {
      const row = $(`daily-row-${daily.guesses.length}`);
      if (row) {
        row.classList.remove('shake');
        void row.offsetWidth;
        row.classList.add('shake');
      }
      showToast(`Enter all ${DAILY_LEN} Hangul letters first!`);
      return;
    }

    const guess = [...daily.currentInput];
    daily.guesses.push(guess);
    daily.currentInput = [];
    daily.shiftActive = false;

    const won = guess.every((ch, idx) => ch === daily.targetJamo[idx]);
    let xpGain = 0;

    if (won) {
      daily.status = 'won';
      sound.playWin();
      setTimeout(() => sound.speakKorean(daily.targetWord.ko), 260);
      await collectWord(daily.targetWord);
      if (!daily.isBonus) progress.dailyWins = (progress.dailyWins || 0) + 1;
      xpGain = daily.isBonus ? 25 : 50;
      showToast(daily.isBonus ? '🎉 Bonus word solved! +25 XP' : '🎉 Daily K-Word Solved! +50 XP');
    } else if (daily.guesses.length >= MAX_DAILY_ROWS) {
      daily.status = 'lost';
      sound.playWrong();
      setTimeout(() => sound.speakKorean(daily.targetWord.ko), 260);
      xpGain = 10;
      showToast(`The word was ${daily.targetWord.ko} (${daily.targetWord.en})`);
    } else {
      sound.playTap();
    }

    if (!daily.isBonus && currentUser) {
      try {
        await persistDailyPlay(currentUser, daily.dateKey, daily.targetWord.ko, daily.guesses, daily.status);
      } catch {
        // Logged
      }
    }

    if (xpGain > 0) {
      await commitProgress(xpGain);
    } else {
      renderHeaderStats();
    }

    renderDailyAll();
    updateSavePrompts();
    return;
  }

  if (daily.currentInput.length < DAILY_LEN) {
    daily.currentInput.push(key);
    daily.shiftActive = false;
    sound.playTap();
    renderDailyAll();
  }
}

function buildDailyShareText() {
  const emojiRows = daily.guesses
    .map((g) =>
      evaluateGuess(g, daily.targetJamo)
        .map((st) => (st === 'correct' ? '🟩' : st === 'present' ? '🟨' : '⬜'))
        .join('')
    )
    .join('\n');

  const header = daily.isBonus
    ? `Hangul Arcade — Bonus K-Word`
    : `Hangul Arcade — Daily K-Word #${daily.puzzleNum}`;
  const score = daily.status === 'won' ? `${daily.guesses.length}/${MAX_DAILY_ROWS}` : `X/${MAX_DAILY_ROWS}`;

  return `${header} (${score}) 🔥${progress.streak}\n${emojiRows}\nPlay free: ${getShareSiteUrl()}`;
}

// ============================================================================
// MODE 4: GLOBAL LEADERBOARD
// ============================================================================
function renderLeaderboard() {
  const container = $('leaderboard-list');
  if (!leaderboardEntries || leaderboardEntries.length === 0) {
    container.innerHTML = `
      <div class="leader-empty">
        <div style="font-size: 32px; margin-bottom: 8px;">🏆</div>
        <strong>Be the first on the Global Leaderboard!</strong>
        <p style="font-size: 13px; margin: 6px 0 0;">Play any mode and sign in with Google to set the #1 Hangul Arcade record.</p>
      </div>
    `;
    return;
  }

  const sorted = [...leaderboardEntries].sort((a, b) => {
    const primary = (b[leaderboardSort] || 0) - (a[leaderboardSort] || 0);
    if (primary !== 0) return primary;
    return (b.xp || 0) - (a.xp || 0);
  });

  const medals = ['🥇', '🥈', '🥉'];
  container.innerHTML = sorted
    .slice(0, 25)
    .map((entry, idx) => {
      const isMe = currentUser && entry.ownerId === currentUser.uid;
      const pos = medals[idx] || `#${idx + 1}`;
      const safeName = escapeHtml(entry.displayName || 'Hangul Player');
      const safeRank = escapeHtml(`${entry.rankBadge || '🌱'} ${entry.rankTitle || 'Hangul Rookie'}`);
      return `
        <div class="leader-row ${isMe ? 'is-me' : ''}">
          <div class="leader-pos">${pos}</div>
          <div>
            <div class="leader-name">${safeName}${isMe ? ' (You)' : ''}</div>
            <div class="leader-sub">${safeRank} · 🔥 ${entry.streak || 0}d streak</div>
          </div>
          <div class="leader-metric leader-secondary-col">
            <strong>${entry.bestSpeedScore || 0}</strong>
            <span>Speed Best</span>
          </div>
          <div class="leader-metric">
            <strong>${entry.xp || 0} XP</strong>
            <span>${entry.dailyWins || 0} Daily Wins</span>
          </div>
        </div>
      `;
    })
    .join('');
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// ============================================================================
// Event Bindings & Physical Keyboard Shortcuts
// ============================================================================
function bindEvents() {
  document.querySelectorAll('.mode-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      sound.playTap();
      switchMode(tab.dataset.mode);
    });
  });

  $('btn-open-guide').addEventListener('click', () => openModal('modal-guide'));
  $('footer-guide-link').addEventListener('click', (e) => {
    e.preventDefault();
    openModal('modal-guide');
  });
  $('btn-open-words').addEventListener('click', () => openModal('modal-words'));
  $('btn-toggle-sound').addEventListener('click', () => {
    sound.setMuted(!sound.muted);
    renderHeaderStats();
    showToast(sound.muted ? 'Sound muted' : 'Sound enabled 🔊');
  });

  // Google Sign-In & Sign-Out
  $('btn-google-signin').addEventListener('click', triggerGoogleSignInAndSave);
  $('btn-google-signout').addEventListener('click', async () => {
    await signOutUser();
    showToast('Signed out.');
  });
  document.querySelectorAll('[data-action="signin-save"]').forEach((btn) => {
    btn.addEventListener('click', triggerGoogleSignInAndSave);
  });

  // Modals
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });
  document.querySelectorAll('.modal-backdrop').forEach((bg) => {
    bg.addEventListener('click', (e) => {
      if (e.target === bg) closeAllModals();
    });
  });

  // Speed Read
  document.querySelectorAll('[data-track]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speed.track = btn.dataset.track;
      document.querySelectorAll('[data-track]').forEach((b) => b.classList.toggle('active', b === btn));
      updateTrackPreview();
      if (speed.running) startSpeedGame();
    });
  });
  $('btn-speed-start').addEventListener('click', startSpeedGame);
  $('btn-speed-replay').addEventListener('click', startSpeedGame);
  $('btn-speed-quit').addEventListener('click', finishSpeedGame);
  $('btn-speed-speak').addEventListener('click', () => {
    if (speed.currentWord) sound.speakKorean(speed.currentWord.ko);
  });
  const syncRomanizationToggles = (show) => {
    $('toggle-speed-rom').checked = show;
    $('toggle-speed-rom-start').checked = show;
    $('speed-rom').classList.toggle('hidden', !show);
    const previewSpan = document.querySelector('.speed-start-preview .preview-en span');
    if (previewSpan) {
      const p = TRACK_PREVIEWS[speed.track];
      previewSpan.textContent = show ? p.rom : 'Pure Hangul mode (romanization hidden)';
    }
    const hintEl = $('speed-rom-start-hint');
    if (hintEl) {
      hintEl.textContent = show
        ? 'Turn OFF for pure Hangul reading practice'
        : 'Pure Hangul Mode ON — read without romanization!';
    }
  };
  $('toggle-speed-rom').addEventListener('change', () => {
    syncRomanizationToggles($('toggle-speed-rom').checked);
  });
  $('toggle-speed-rom-start').addEventListener('change', () => {
    syncRomanizationToggles($('toggle-speed-rom-start').checked);
  });
  $('btn-speed-share').addEventListener('click', () => {
    const acc = speed.totalCount > 0 ? Math.round((speed.correctCount / speed.totalCount) * 100) : 0;
    const text = `⚡ Hangul Arcade — Speed Read\nScore: ${speed.score} | Accuracy: ${acc}% | Max Combo: ${speed.maxCombo}x\nCan you read Korean faster than me?\n${getShareSiteUrl()}`;
    copyOrShare(text);
  });

  // Syllable Craft
  document.querySelectorAll('[data-tier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      craft.tier = Number(btn.dataset.tier);
      craft.queue = [];
      document.querySelectorAll('[data-tier]').forEach((b) => b.classList.toggle('active', b === btn));
      loadCraftPuzzle();
    });
  });
  $('btn-craft-speak').addEventListener('click', () => {
    if (craft.current) sound.speakKorean(craft.current.ko, false);
  });
  $('btn-craft-slow').addEventListener('click', () => {
    if (craft.current) sound.speakKorean(craft.current.ko, true);
  });
  $('btn-craft-clear').addEventListener('click', undoCraftTile);
  $('btn-craft-hint').addEventListener('click', giveCraftHint);
  $('btn-craft-check').addEventListener('click', checkCraftAnswer);
  $('btn-craft-next').addEventListener('click', loadCraftPuzzle);

  // Daily K-Word
  $('toggle-daily-clue').addEventListener('change', renderDailyAll);
  $('btn-daily-speak').addEventListener('click', () => {
    if (daily.targetWord) sound.speakKorean(daily.targetWord.ko);
  });
  $('btn-daily-share').addEventListener('click', () => copyOrShare(buildDailyShareText()));
  $('btn-daily-bonus').addEventListener('click', () => initDailyPuzzle(true));
  $('btn-daily-next-bonus').addEventListener('click', () => initDailyPuzzle(true));

  // Leaderboard sorting
  document.querySelectorAll('[data-lb-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      leaderboardSort = btn.dataset.lbSort;
      document.querySelectorAll('[data-lb-sort]').forEach((b) => b.classList.toggle('active', b === btn));
      renderLeaderboard();
    });
  });

  // Global keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === 'Escape') {
      closeAllModals();
      return;
    }
    if (document.querySelector('.modal-backdrop.open')) return;

    if (activeMode === 'speed' && speed.running) {
      if (['1', '2', '3', '4'].includes(e.key)) {
        handleSpeedAnswer(Number(e.key) - 1);
      }
      return;
    }

    if (activeMode === 'craft') {
      if (e.key === 'Backspace') {
        e.preventDefault();
        undoCraftTile();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (craft.solved) loadCraftPuzzle();
        else checkCraftAnswer();
      } else if (QWERTY_TO_JAMO[e.key]) {
        const jamo = QWERTY_TO_JAMO[e.key];
        const match = craft.bankTiles.find((t) => !t.used && t.jamo === jamo);
        if (match) placeCraftTile(match.id);
      }
      return;
    }

    if (activeMode === 'daily') {
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleDailyKey('BACK');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleDailyKey('ENTER');
      } else if (QWERTY_TO_JAMO[e.key]) {
        handleDailyKey(QWERTY_TO_JAMO[e.key]);
      }
    }
  });
}

// ============================================================================
// Auth & Live Data Subscriptions
// ============================================================================
function initCloudSync() {
  // Public Global Leaderboard subscription (isPublic == true)
  subscribeToLeaderboard(
    (entries) => {
      leaderboardEntries = entries;
      renderLeaderboard();
    },
    () => {
      $('leaderboard-list').innerHTML = `
        <div class="leader-empty">
          <strong>Rankings temporarily unavailable.</strong>
          <p style="font-size: 13px; margin: 6px 0 0;">Play any mode and refresh in a moment.</p>
        </div>
      `;
    }
  );

  // Authenticated user-scoped subscriptions
  watchAuth((user) => {
    currentUser = user;
    if (unsubUserData) {
      unsubUserData();
      unsubUserData = null;
    }

    if (!user) {
      // Reset view state on sign-out so previous user data isn't shown
      progress.xp = 0;
      progress.streak = 0;
      progress.lastPlayedDate = null;
      progress.bestSpeedScore = 0;
      progress.bestCraftStreak = 0;
      progress.dailyWins = 0;
      progress.wordbook = {};
      progress.hasUnsavedSessionProgress = false;
      renderHeaderStats();
      renderLeaderboard();
      updateSavePrompts();
      return;
    }

    let initialProfileHandled = false;
    unsubUserData = subscribeToUserData(user, {
      onProfile: async (cloudProfile) => {
        if (!initialProfileHandled) {
          initialProfileHandled = true;
          if (progress.hasUnsavedSessionProgress || !cloudProfile) {
            await flushSessionProgressToCloud(user, cloudProfile);
          } else {
            progress.xp = cloudProfile.xp || 0;
            progress.streak = cloudProfile.streak || 0;
            progress.lastPlayedDate = cloudProfile.lastPlayedDate || null;
            progress.bestSpeedScore = cloudProfile.bestSpeedScore || 0;
            progress.bestCraftStreak = cloudProfile.bestCraftStreak || 0;
            progress.dailyWins = cloudProfile.dailyWins || 0;
          }
        } else if (cloudProfile) {
          progress.xp = cloudProfile.xp || 0;
          progress.streak = cloudProfile.streak || 0;
          progress.lastPlayedDate = cloudProfile.lastPlayedDate || null;
          progress.bestSpeedScore = cloudProfile.bestSpeedScore || 0;
          progress.bestCraftStreak = cloudProfile.bestCraftStreak || 0;
          progress.dailyWins = cloudProfile.dailyWins || 0;
        }
        renderHeaderStats();
        renderLeaderboard();
        updateSavePrompts();
      },
      onWordbook: (cloudBook) => {
        progress.wordbook = { ...progress.wordbook, ...cloudBook };
        renderHeaderStats();
      },
      onDailyPlay: (cloudDaily) => {
        if (cloudDaily && !daily.isBonus) {
          initDailyPuzzle(false, cloudDaily);
        }
      },
    });

    renderHeaderStats();
    updateSavePrompts();
  });
}

// ============================================================================
// Boot
// ============================================================================
function init() {
  renderHeaderStats();
  renderResources();
  renderGuideModal();
  updateTrackPreview();
  loadCraftPuzzle();
  initDailyPuzzle(false);
  bindEvents();
  initCloudSync();
}

init();
