import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { SITE_CONFIG } from './config.js';

// Normalize 127.0.0.1 to localhost on load so Google Sign-In popup works locally
export function ensureLocalhostOrigin() {
  if (typeof window === 'undefined') return true;
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return false;
  }
  return true;
}

export function getStandaloneUrl() {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') {
    u.hostname = 'localhost';
    return u.toString();
  }
  if (
    u.hostname === 'localhost' ||
    u.hostname.endsWith('.cloud.run') ||
    u.hostname.endsWith('.run.app')
  ) {
    return u.toString();
  }
  return SITE_CONFIG.siteUrl;
}

export function isEmbeddedIframe() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const RANKS = [
  { minXp: 0, title: 'Hangul Rookie', badge: '🌱' },
  { minXp: 150, title: 'Jamo Explorer', badge: '🧭' },
  { minXp: 400, title: 'Café Reader', badge: '☕' },
  { minXp: 850, title: 'Seoul Navigator', badge: '🚇' },
  { minXp: 1500, title: 'K-Culture Pro', badge: '🎤' },
  { minXp: 2600, title: 'Sejong Master', badge: '👑' },
];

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

export function getTodayUTC() {
  return new Date().toISOString().slice(0, 10);
}

export function getYesterdayUTC() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function getSafeDisplayName(user) {
  const raw = (user?.displayName || '').replace(/[\r\n]+/g, ' ').trim();
  if (!raw || raw.includes('@')) return 'Hangul Player';
  return raw.slice(0, 40);
}

const POPUP_FALLBACK_CODES = new Set([
  'auth/popup-blocked',
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
  'auth/unauthorized-domain',
]);

export async function signInWithGoogle() {
  if (!ensureLocalhostOrigin()) return { user: null, needsStandaloneBrowser: false };
  try {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    return { user: result.user, needsStandaloneBrowser: false, errorCode: null };
  } catch (err) {
    const code = err?.code || '';
    return {
      user: null,
      needsStandaloneBrowser: isEmbeddedIframe() || POPUP_FALLBACK_CODES.has(code),
      errorCode: code,
      errorMessage: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function signOutUser() {
  await signOut(auth);
}

export function watchAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

/**
 * Subscribe to the public Global Leaderboard (top 50 public entries).
 */
export function subscribeToLeaderboard(onEntries, onErr) {
  const q = query(
    collection(db, 'leaderboardEntries'),
    where('isPublic', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = [];
      snap.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data() });
      });
      onEntries(list);
    },
    (err) => {
      if (onErr) onErr(err);
      try {
        handleFirestoreError(err, OperationType.LIST, 'leaderboardEntries');
      } catch {
        // Already logged structured FirestoreErrorInfo
      }
    }
  );
}

/**
 * Subscribe to authenticated user's private profile, wordbook, and today's Daily K-Word play.
 */
export function subscribeToUserData(user, { onProfile, onWordbook, onDailyPlay }) {
  const uid = user.uid;
  const profileRef = doc(db, 'playerProfiles', uid);
  const wordbookQuery = query(
    collection(db, 'wordbookEntries'),
    where('ownerId', '==', uid),
    limit(200)
  );
  const dateKey = getTodayUTC();
  const dailyRef = doc(db, 'dailyPlays', `${uid}_${dateKey}`);

  // Connectivity check on authenticated owner path
  getDocFromServer(profileRef).catch((err) => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('the client is offline')) {
      console.error('Firestore connectivity issue: client appears offline. Check network or project config.');
    }
  });

  const unsubProfile = onSnapshot(
    profileRef,
    (snap) => {
      onProfile(snap.exists() ? snap.data() : null);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, `playerProfiles/${uid}`);
      } catch {
        // Logged
      }
    }
  );

  const unsubWords = onSnapshot(
    wordbookQuery,
    (snap) => {
      const book = {};
      snap.forEach((d) => {
        const data = d.data();
        if (data?.ko) book[data.ko] = data;
      });
      onWordbook(book);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'wordbookEntries');
      } catch {
        // Logged
      }
    }
  );

  const unsubDaily = onSnapshot(
    dailyRef,
    (snap) => {
      onDailyPlay(snap.exists() ? snap.data() : null);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, `dailyPlays/${uid}_${dateKey}`);
      } catch {
        // Logged
      }
    }
  );

  return () => {
    unsubProfile();
    unsubWords();
    unsubDaily();
  };
}

/**
 * Persist player profile & public leaderboard entry together.
 */
export async function syncProfileAndLeaderboard(user, progress) {
  if (!user) return;
  const uid = user.uid;
  const displayName = getSafeDisplayName(user);
  const xp = Math.max(0, Math.min(1000000, Math.floor(progress.xp || 0)));
  const streak = Math.max(0, Math.min(10000, Math.floor(progress.streak || 0)));
  const bestSpeedScore = Math.max(0, Math.min(10000, Math.floor(progress.bestSpeedScore || 0)));
  const bestCraftStreak = Math.max(0, Math.min(10000, Math.floor(progress.bestCraftStreak || 0)));
  const dailyWins = Math.max(0, Math.min(10000, Math.floor(progress.dailyWins || 0)));
  const lastPlayedDate = progress.lastPlayedDate || getTodayUTC();
  const countryFlag = String(progress.countryFlag || '🌍').trim().slice(0, 8) || '🌍';
  const { current } = getRank(xp);

  const profilePath = `playerProfiles/${uid}`;
  const leaderPath = `leaderboardEntries/${uid}`;

  try {
    await setDoc(doc(db, 'playerProfiles', uid), {
      ownerId: uid,
      displayName,
      xp,
      streak,
      lastPlayedDate,
      bestSpeedScore,
      bestCraftStreak,
      dailyWins,
      countryFlag,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, profilePath);
  }

  try {
    await setDoc(doc(db, 'leaderboardEntries', uid), {
      ownerId: uid,
      displayName,
      rankTitle: current.title,
      rankBadge: current.badge,
      countryFlag,
      xp,
      bestSpeedScore,
      streak,
      dailyWins,
      isPublic: true,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, leaderPath);
  }
}

/**
 * Persist a mastered word in the user's personal Wordbook.
 */
export async function persistWordbookEntry(user, wordObj, hits) {
  if (!user || !wordObj?.ko) return;
  const uid = user.uid;
  const safeKo = String(wordObj.ko).slice(0, 20);
  const docId = `${uid}_${safeKo}`;
  const path = `wordbookEntries/${docId}`;
  try {
    await setDoc(doc(db, 'wordbookEntries', docId), {
      ownerId: uid,
      ko: safeKo,
      rom: String(wordObj.rom || '').slice(0, 50),
      en: String(wordObj.en || '').slice(0, 60),
      hits: Math.max(1, Math.min(10000, Math.floor(hits || 1))),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

/**
 * Persist today's Daily K-Word puzzle progress.
 */
export async function persistDailyPlay(user, dateKey, wordKo, guesses, status) {
  if (!user) return;
  const uid = user.uid;
  const docId = `${uid}_${dateKey}`;
  const path = `dailyPlays/${docId}`;
  try {
    await setDoc(doc(db, 'dailyPlays', docId), {
      ownerId: uid,
      dateKey,
      wordKo: String(wordKo).slice(0, 10),
      guessesJson: JSON.stringify(guesses).slice(0, 600),
      status,
      attempts: Math.max(0, Math.min(6, guesses.length)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
