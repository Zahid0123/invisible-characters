/**
 * @typedef {'space' | 'zero-width' | 'bidi' | 'filler'} Category
 * @typedef {{ char: string, codePoint: number, code: string, name: string, category: Category }} InvisibleCharacter
 */

/** @type {Array<[number, string, Category]>} */
const TABLE = [
  [0x00a0, 'NO-BREAK SPACE', 'space'],
  [0x00ad, 'SOFT HYPHEN', 'zero-width'],
  [0x034f, 'COMBINING GRAPHEME JOINER', 'zero-width'],
  [0x061c, 'ARABIC LETTER MARK', 'bidi'],
  [0x115f, 'HANGUL CHOSEONG FILLER', 'filler'],
  [0x1160, 'HANGUL JUNGSEONG FILLER', 'filler'],
  [0x1680, 'OGHAM SPACE MARK', 'space'],
  [0x180e, 'MONGOLIAN VOWEL SEPARATOR', 'zero-width'],
  [0x2000, 'EN QUAD', 'space'],
  [0x2001, 'EM QUAD', 'space'],
  [0x2002, 'EN SPACE', 'space'],
  [0x2003, 'EM SPACE', 'space'],
  [0x2004, 'THREE-PER-EM SPACE', 'space'],
  [0x2005, 'FOUR-PER-EM SPACE', 'space'],
  [0x2006, 'SIX-PER-EM SPACE', 'space'],
  [0x2007, 'FIGURE SPACE', 'space'],
  [0x2008, 'PUNCTUATION SPACE', 'space'],
  [0x2009, 'THIN SPACE', 'space'],
  [0x200a, 'HAIR SPACE', 'space'],
  [0x200b, 'ZERO WIDTH SPACE', 'zero-width'],
  [0x200c, 'ZERO WIDTH NON-JOINER', 'zero-width'],
  [0x200d, 'ZERO WIDTH JOINER', 'zero-width'],
  [0x200e, 'LEFT-TO-RIGHT MARK', 'bidi'],
  [0x200f, 'RIGHT-TO-LEFT MARK', 'bidi'],
  [0x202a, 'LEFT-TO-RIGHT EMBEDDING', 'bidi'],
  [0x202b, 'RIGHT-TO-LEFT EMBEDDING', 'bidi'],
  [0x202c, 'POP DIRECTIONAL FORMATTING', 'bidi'],
  [0x202d, 'LEFT-TO-RIGHT OVERRIDE', 'bidi'],
  [0x202e, 'RIGHT-TO-LEFT OVERRIDE', 'bidi'],
  [0x202f, 'NARROW NO-BREAK SPACE', 'space'],
  [0x205f, 'MEDIUM MATHEMATICAL SPACE', 'space'],
  [0x2060, 'WORD JOINER', 'zero-width'],
  [0x2061, 'FUNCTION APPLICATION', 'zero-width'],
  [0x2062, 'INVISIBLE TIMES', 'zero-width'],
  [0x2063, 'INVISIBLE SEPARATOR', 'zero-width'],
  [0x2064, 'INVISIBLE PLUS', 'zero-width'],
  [0x2066, 'LEFT-TO-RIGHT ISOLATE', 'bidi'],
  [0x2067, 'RIGHT-TO-LEFT ISOLATE', 'bidi'],
  [0x2068, 'FIRST STRONG ISOLATE', 'bidi'],
  [0x2069, 'POP DIRECTIONAL ISOLATE', 'bidi'],
  [0x2800, 'BRAILLE PATTERN BLANK', 'filler'],
  [0x3000, 'IDEOGRAPHIC SPACE', 'space'],
  [0x3164, 'HANGUL FILLER', 'filler'],
  [0xfeff, 'ZERO WIDTH NO-BREAK SPACE', 'zero-width'],
  [0xffa0, 'HALFWIDTH HANGUL FILLER', 'filler'],
];

/** Every character this library knows about, in code point order. */
export const characters = Object.freeze(
  TABLE.map(([codePoint, name, category]) =>
    Object.freeze({
      char: String.fromCodePoint(codePoint),
      codePoint,
      code: `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`,
      name,
      category,
    }),
  ),
);

const BY_CHAR = new Map(characters.map((entry) => [entry.char, entry]));

const JOINERS = new Set(['\u200c', '\u200d']);
const BEFORE_JOINER = /[\p{L}\p{M}\p{Extended_Pictographic}\p{Emoji_Modifier}]$/u;
const AFTER_JOINER = /^[\p{L}\p{M}\p{Extended_Pictographic}]/u;
const ASCII_END = /[\x00-\x7f]$/;
const ASCII_START = /^[\x00-\x7f]/;

/**
 * Joiners are required in emoji sequences and in scripts such as Persian,
 * Urdu and Hindi, so one sitting between two such characters is legitimate.
 */
function isMeaningfulJoiner(text, index) {
  if (!JOINERS.has(text[index])) return false;
  const before = text.slice(Math.max(0, index - 2), index);
  const after = text.slice(index + 1, index + 3);
  return (
    BEFORE_JOINER.test(before) &&
    AFTER_JOINER.test(after) &&
    !ASCII_END.test(before) &&
    !ASCII_START.test(after)
  );
}

function assertString(text) {
  if (typeof text !== 'string') {
    throw new TypeError(`Expected a string, received ${typeof text}`);
  }
}

/**
 * Find invisible characters in a string.
 * `index` is a UTF-16 offset; `line` and `column` start at 1.
 */
export function find(text, { keepJoiners = true } = {}) {
  assertString(text);
  const matches = [];
  let line = 1;
  let lineStart = 0;
  // Every listed character is a single UTF-16 unit, so indexing is safe.
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '\n') {
      line++;
      lineStart = index + 1;
      continue;
    }
    const entry = BY_CHAR.get(char);
    if (!entry || (keepJoiners && isMeaningfulJoiner(text, index))) continue;
    matches.push({ ...entry, index, line, column: index - lineStart + 1 });
  }
  return matches;
}

/** True when the string contains at least one invisible character. */
export function has(text, options) {
  return find(text, options).length > 0;
}

/** Replace unusual spaces with a normal space and delete everything else. */
export function clean(text, options) {
  let result = '';
  let last = 0;
  for (const { index, category } of find(text, options)) {
    result += text.slice(last, index) + (category === 'space' ? ' ' : '');
    last = index + 1;
  }
  return result + text.slice(last);
}

/** Make invisible characters visible, e.g. `a[U+200B]b`. */
export function reveal(text, options) {
  let result = '';
  let last = 0;
  for (const { index, code } of find(text, options)) {
    result += `${text.slice(last, index)}[${code}]`;
    last = index + 1;
  }
  return result + text.slice(last);
}

/** True when a string is empty or contains only whitespace and invisible characters. */
export function isBlank(text) {
  return clean(text, { keepJoiners: false }).trim() === '';
}
