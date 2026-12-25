/**
 * Hangul Unicode Composition, Decomposition & Reference Engine
 * Supports full modern Hangul syllables (U+AC00 - U+D7A3) and Jamo stream assembly.
 */

export const CHOSEONG = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

export const JUNGSEONG = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ',
  'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ',
];

export const JONGSEONG = [
  '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ',
  'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

const CHOSEONG_SET = new Set(CHOSEONG);
const JUNGSEONG_SET = new Set(JUNGSEONG);
const JONGSEONG_SET = new Set(JONGSEONG.filter(Boolean));

// Compound vowel combinations for natural typing
const COMPOUND_VOWELS = {
  'ㅗㅏ': 'ㅘ',
  'ㅗㅐ': 'ㅙ',
  'ㅗㅣ': 'ㅚ',
  'ㅜㅓ': 'ㅝ',
  'ㅜㅔ': 'ㅞ',
  'ㅜㅣ': 'ㅟ',
  'ㅡㅣ': 'ㅢ',
};

const REVERSE_COMPOUND_VOWELS = {
  'ㅘ': ['ㅗ', 'ㅏ'],
  'ㅙ': ['ㅗ', 'ㅐ'],
  'ㅚ': ['ㅗ', 'ㅣ'],
  'ㅝ': ['ㅜ', 'ㅓ'],
  'ㅞ': ['ㅜ', 'ㅔ'],
  'ㅟ': ['ㅜ', 'ㅣ'],
  'ㅢ': ['ㅡ', 'ㅣ'],
};

const REVERSE_COMPOUND_JONG = {
  'ㄳ': ['ㄱ', 'ㅅ'],
  'ㄵ': ['ㄴ', 'ㅈ'],
  'ㄶ': ['ㄴ', 'ㅎ'],
  'ㄺ': ['ㄹ', 'ㄱ'],
  'ㄻ': ['ㄹ', 'ㅁ'],
  'ㄼ': ['ㄹ', 'ㅂ'],
  'ㄽ': ['ㄹ', 'ㅅ'],
  'ㄾ': ['ㄹ', 'ㅌ'],
  'ㄿ': ['ㄹ', 'ㅍ'],
  'ㅀ': ['ㄹ', 'ㅎ'],
  'ㅄ': ['ㅂ', 'ㅅ'],
};

export function isConsonant(ch) {
  return CHOSEONG_SET.has(ch);
}

export function isVowel(ch) {
  return JUNGSEONG_SET.has(ch);
}

export function isHangulSyllable(ch) {
  if (!ch || ch.length !== 1) return false;
  const code = ch.charCodeAt(0);
  return code >= 0xac00 && code <= 0xd7a3;
}

/**
 * Compose single syllable from cho, jung, optional jong.
 */
export function composeSyllable(cho, jung, jong = '') {
  const choIdx = CHOSEONG.indexOf(cho);
  const jungIdx = JUNGSEONG.indexOf(jung);
  const jongIdx = JONGSEONG.indexOf(jong || '');
  if (choIdx < 0 || jungIdx < 0 || jongIdx < 0) return null;
  return String.fromCharCode(0xac00 + choIdx * 21 * 28 + jungIdx * 28 + jongIdx);
}

/**
 * Decompose a single Hangul syllable into [cho, jung] or [cho, jung, jong].
 * Keeps compound vowels like ㅘ intact by default, or splits when expandCompound=true.
 */
export function decomposeSyllable(ch, expandCompound = false) {
  if (!isHangulSyllable(ch)) return [ch];
  const offset = ch.charCodeAt(0) - 0xac00;
  const choIdx = Math.floor(offset / (21 * 28));
  const jungIdx = Math.floor((offset % (21 * 28)) / 28);
  const jongIdx = offset % 28;

  const out = [CHOSEONG[choIdx]];
  const v = JUNGSEONG[jungIdx];
  if (expandCompound && REVERSE_COMPOUND_VOWELS[v]) {
    out.push(...REVERSE_COMPOUND_VOWELS[v]);
  } else {
    out.push(v);
  }

  if (jongIdx > 0) {
    const j = JONGSEONG[jongIdx];
    if (expandCompound && REVERSE_COMPOUND_JONG[j]) {
      out.push(...REVERSE_COMPOUND_JONG[j]);
    } else {
      out.push(j);
    }
  }
  return out;
}

/**
 * Decompose a full Hangul word into a flat array of Jamo characters.
 */
export function decomposeWord(word, expandCompound = false) {
  const result = [];
  for (const ch of word) {
    if (isHangulSyllable(ch)) {
      result.push(...decomposeSyllable(ch, expandCompound));
    } else if (ch.trim()) {
      result.push(ch);
    }
  }
  return result;
}

/**
 * Assemble an array of Jamo characters into readable Hangul syllables in real time.
 * Example: ['ㅅ', 'ㅏ', 'ㄹ', 'ㅏ', 'ㅇ'] -> '사랑'
 */
export function assembleJamo(jamoList) {
  let out = '';
  let cho = null;
  let jung = null;
  let jong = null;

  const flush = () => {
    if (cho && jung) {
      out += composeSyllable(cho, jung, jong || '');
    } else if (cho) {
      out += cho;
    } else if (jung) {
      out += jung;
    }
    cho = null;
    jung = null;
    jong = null;
  };

  for (const ch of jamoList) {
    if (isConsonant(ch)) {
      if (cho === null) {
        cho = ch;
      } else if (jung === null) {
        flush();
        cho = ch;
      } else if (jong === null) {
        if (JONGSEONG_SET.has(ch)) {
          jong = ch;
        } else {
          flush();
          cho = ch;
        }
      } else {
        flush();
        cho = ch;
      }
    } else if (isVowel(ch)) {
      if (cho === null) {
        flush();
        out += ch;
      } else if (jung === null) {
        jung = ch;
      } else if (jong === null) {
        const combined = COMPOUND_VOWELS[jung + ch];
        if (combined) {
          jung = combined;
        } else {
          flush();
          out += ch;
        }
      } else {
        // Carry final consonant over as next syllable's initial consonant
        const nextCho = jong;
        jong = null;
        flush();
        cho = nextCho;
        jung = ch;
      }
    } else {
      flush();
      out += ch;
    }
  }
  flush();
  return out;
}

/**
 * Reference guide data with English sound hints & memorable visual shapes
 */
export const HANGUL_GUIDE = {
  basicConsonants: [
    { jamo: 'ㄱ', rom: 'g / k', name: 'giyeok', mnemonic: 'Looks like a Gun / angle', sample: '가' },
    { jamo: 'ㄴ', rom: 'n', name: 'nieun', mnemonic: 'Looks like a Nose', sample: '나' },
    { jamo: 'ㄷ', rom: 'd / t', name: 'digeut', mnemonic: 'Looks like a Door frame', sample: '다' },
    { jamo: 'ㄹ', rom: 'r / l', name: 'rieul', mnemonic: 'Winds like a Rattlesnake / Road', sample: '라' },
    { jamo: 'ㅁ', rom: 'm', name: 'mieum', mnemonic: 'Square like a Mouth', sample: '마' },
    { jamo: 'ㅂ', rom: 'b / p', name: 'bieup', mnemonic: 'Looks like a Bucket', sample: '바' },
    { jamo: 'ㅅ', rom: 's', name: 'siot', mnemonic: 'Looks like a Standing person', sample: '사' },
    { jamo: 'ㅇ', rom: 'silent / -ng', name: 'ieung', mnemonic: 'Zero = silent at start, -ng at end', sample: '아' },
    { jamo: 'ㅈ', rom: 'j', name: 'jieut', mnemonic: 'Person with a hat (Jester)', sample: '자' },
    { jamo: 'ㅊ', rom: 'ch', name: 'chieut', mnemonic: 'ㅈ + extra puff of air = ch', sample: '차' },
    { jamo: 'ㅋ', rom: 'k', name: 'kieuk', mnemonic: 'ㄱ + extra bar = strong K', sample: '카' },
    { jamo: 'ㅌ', rom: 't', name: 'tieut', mnemonic: 'ㄷ + extra bar = strong T', sample: '타' },
    { jamo: 'ㅍ', rom: 'p', name: 'pieup', mnemonic: 'Looks like a Part II / Pillar (P)', sample: '파' },
    { jamo: 'ㅎ', rom: 'h', name: 'hieut', mnemonic: 'Person wearing a Hat (H)', sample: '하' },
  ],
  doubleConsonants: [
    { jamo: 'ㄲ', rom: 'kk', name: 'ssang-giyeok', mnemonic: 'Tense, sharp K (no air)', sample: '까' },
    { jamo: 'ㄸ', rom: 'tt', name: 'ssang-digeut', mnemonic: 'Tense, sharp T', sample: '따' },
    { jamo: 'ㅃ', rom: 'pp', name: 'ssang-bieup', mnemonic: 'Tense, sharp P (Oppa!)', sample: '빠' },
    { jamo: 'ㅆ', rom: 'ss', name: 'ssang-siot', mnemonic: 'Sharp S hiss', sample: '싸' },
    { jamo: 'ㅉ', rom: 'jj', name: 'ssang-jieut', mnemonic: 'Tense J (Jinjja!)', sample: '짜' },
  ],
  basicVowels: [
    { jamo: 'ㅏ', rom: 'a', name: 'a', mnemonic: 'Line points right → "ah" (father)', sample: '아' },
    { jamo: 'ㅑ', rom: 'ya', name: 'ya', mnemonic: 'Two ticks right → "yah"', sample: '야' },
    { jamo: 'ㅓ', rom: 'eo', name: 'eo', mnemonic: 'Line points left → "uh" (song)', sample: '어' },
    { jamo: 'ㅕ', rom: 'yeo', name: 'yeo', mnemonic: 'Two ticks left → "yuh"', sample: '여' },
    { jamo: 'ㅗ', rom: 'o', name: 'o', mnemonic: 'Points Over the horizon → "oh"', sample: '오' },
    { jamo: 'ㅛ', rom: 'yo', name: 'yo', mnemonic: 'Two ticks up → "yo"', sample: '요' },
    { jamo: 'ㅜ', rom: 'u', name: 'u', mnemonic: 'Points Under the line → "oo"', sample: '우' },
    { jamo: 'ㅠ', rom: 'yu', name: 'yu', mnemonic: 'Two ticks down → "you"', sample: '유' },
    { jamo: 'ㅡ', rom: 'eu', name: 'eu', mnemonic: 'Flat brook → smile wide "eu"', sample: '으' },
    { jamo: 'ㅣ', rom: 'i', name: 'i', mnemonic: 'Tall tree → "ee" (tree)', sample: '이' },
  ],
  compoundVowels: [
    { jamo: 'ㅐ', rom: 'ae', name: 'ae', mnemonic: 'ㅏ + ㅣ → "eh" (care)', sample: '애' },
    { jamo: 'ㅔ', rom: 'e', name: 'e', mnemonic: 'ㅓ + ㅣ → "eh" (met)', sample: '에' },
    { jamo: 'ㅘ', rom: 'wa', name: 'wa', mnemonic: 'ㅗ + ㅏ → "wa"', sample: '와' },
    { jamo: 'ㅝ', rom: 'wo', name: 'wo', mnemonic: 'ㅜ + ㅓ → "wo"', sample: '워' },
    { jamo: 'ㅚ', rom: 'oe', name: 'oe', mnemonic: 'ㅗ + ㅣ → "we"', sample: '외' },
    { jamo: 'ㅟ', rom: 'wi', name: 'wi', mnemonic: 'ㅜ + ㅣ → "wi"', sample: '위' },
    { jamo: 'ㅢ', rom: 'ui', name: 'ui', mnemonic: 'ㅡ + ㅣ → "eu-i"', sample: '의' },
  ],
};

// Quick lookup map for any jamo's short romanization label
export const JAMO_ROMAN = {};
for (const group of Object.values(HANGUL_GUIDE)) {
  for (const item of group) {
    JAMO_ROMAN[item.jamo] = item.rom;
  }
}
JAMO_ROMAN['ㅒ'] = 'yae';
JAMO_ROMAN['ㅖ'] = 'ye';
JAMO_ROMAN['ㅙ'] = 'wae';
JAMO_ROMAN['ㅞ'] = 'we';

// Standard 2-bulsik physical QWERTY -> Korean Jamo keyboard mapping
export const QWERTY_TO_JAMO = {
  q: 'ㅂ', Q: 'ㅃ', w: 'ㅈ', W: 'ㅉ', e: 'ㄷ', E: 'ㄸ', r: 'ㄱ', R: 'ㄲ', t: 'ㅅ', T: 'ㅆ',
  y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', O: 'ㅒ', p: 'ㅔ', P: 'ㅖ',
  a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
  z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
};
