# invisible-characters

List, detect, reveal and remove invisible Unicode characters in JavaScript. No dependencies.

Zero width spaces, blank fillers and direction marks are easy to paste by accident and hard to see. They can break string comparisons, searches, form validation and source code.

> **Status:** early release (0.1.0). The API may change before 1.0. Not yet published to npm.

## Usage

Requires Node.js 20 or later. Clone this repository, then import from `src/index.js`:

```js
import { characters, clean, find, has, isBlank, reveal } from './src/index.js';

has('pass\u200bword');       // true
clean('pass\u200bword');     // 'password'
clean('10\u00a0kg');         // '10 kg' (with a normal space)
reveal('a\u200bb');          // 'a[U+200B]b'
isBlank('\u3164');           // true

find('a\u200bb');
// [{ char: '\u200b', codePoint: 8203, code: 'U+200B',
//    name: 'ZERO WIDTH SPACE', category: 'zero-width',
//    index: 1, line: 1, column: 2 }]
```

## API

| Export | Result |
| --- | --- |
| `characters` | Every supported character, with its code, name and category |
| `find(text, options?)` | Each match with its index, line and column |
| `has(text, options?)` | Whether the text contains any |
| `clean(text, options?)` | Text with unusual spaces made normal and other matches deleted |
| `reveal(text, options?)` | Text with each match shown as its code point |
| `isBlank(text)` | Whether the text is empty or looks empty |

Categories are `space`, `zero-width`, `bidi` and `filler`.

### Emoji and non-Latin text

Some invisible characters are necessary. Zero width joiners hold emoji such as 👩‍💻 together, and Persian, Urdu and Hindi use joiners and non-joiners for correct spelling. These are ignored by default. Pass `{ keepJoiners: false }` to match them too.

`clean` also removes direction marks, which can change how mixed right-to-left and left-to-right text is displayed. Use `find` first if that matters for your text.

Variation selectors and tag characters are not covered, because many emoji depend on them.

## Command line

```sh
node bin/cli.js README.md src/index.js
```

Each match is printed as `file:line:column`. The exit code is 0 when nothing is found, 1 when something is found and 2 on an error, so it can be used in CI.

## Related

[Blank Space Copy and Paste](https://blankspacecopyandpaste.net) is a free web tool for copying invisible characters, run by the maintainer of this library.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
