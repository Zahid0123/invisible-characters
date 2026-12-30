export type Category = 'space' | 'zero-width' | 'bidi' | 'filler';

export interface InvisibleCharacter {
  readonly char: string;
  readonly codePoint: number;
  /** For example `U+200B`. */
  readonly code: string;
  readonly name: string;
  readonly category: Category;
}

export interface Match extends InvisibleCharacter {
  /** UTF-16 offset in the string. */
  readonly index: number;
  /** Starts at 1. */
  readonly line: number;
  /** Starts at 1, in UTF-16 units. */
  readonly column: number;
}

export interface Options {
  /**
   * Ignore zero width joiners and non-joiners that emoji and scripts such as
   * Persian, Urdu and Hindi need. Default: true.
   */
  keepJoiners?: boolean;
}

export const characters: readonly InvisibleCharacter[];
export function find(text: string, options?: Options): Match[];
export function has(text: string, options?: Options): boolean;
export function clean(text: string, options?: Options): string;
export function reveal(text: string, options?: Options): string;
export function isBlank(text: string): boolean;
