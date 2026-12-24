/* Font data for Shusha (Hindi).
 * Codes ! to z were checked against the character map of the Shusha font. The codes above z are from the MIT licensed
 * krutiextract project (Bharat Choudhary), which checked them against the font file.
 * See docs/HOW-IT-WORKS.md.
 * l2u: legacy code point -> Unicode. '@REPH' marks the post-base reph glyph; '@REPH+X' a reph combined with X.
 */
(function (root) {
  var font = {
  "id": "hi-shusha",
  "name": "Shusha",
  "lang": "hi",
  "script": "devanagari",
  "merges": [
    [
      "एे",
      "ऐ"
    ],
    [
      "एॅ",
      "ऍ"
    ]
  ],
  "prefer": {
    "श्": "S",
    "्र": "`",
    "ई": "[-",
    "।": "."
  },
  "raRound": "/",
  "stem": "a",
  "halant": "\\",
  "matraSeq": {
    "ो": "ao",
    "ौ": "aO",
    "ॉ": "a^"
  },
  "vowels": {
    "आ": "Aa",
    "ई": "[-",
    "ऐ": "eo",
    "ओ": "Aao",
    "औ": "AaO",
    "ऑ": "Aa^"
  },
  "l2uSeq": {
    "[-": "ई"
  },
  "exclude": [
    "š"
  ],
  "digits": "ascii",
  "l2u": {
    "!": "ॐ",
    "#": "ख्",
    "$": "रू",
    "%": "त्",
    "&": "ज्ञ",
    "'": "'",
    "(": "ह्य",
    ")": "हृ",
    "*": "ह्",
    "+": "ट्ट",
    ",": "़",
    "-": "@REPH",
    ".": "।",
    "/": "्र",
    ":": "ः",
    ";": "ऌ",
    "<": "त्त्",
    "=": "ङ",
    ">": "क्त",
    "?": "ऋ",
    "@": "क्",
    "A": "अ",
    "B": "भ्",
    "C": "छ",
    "D": "ड",
    "E": "श्र्",
    "F": "फ्",
    "G": "घ्",
    "H": "ञ्",
    "I": "ी",
    "J": "झ्",
    "K": "ख",
    "L": "ळ",
    "M": "ं",
    "N": "ण्",
    "O": "ै",
    "P": "प्",
    "Q": "ध्",
    "R": "ृ",
    "S": "श्",
    "T": "ट",
    "U": "ू",
    "V": "द्य",
    "W": "द्व",
    "X": "श्",
    "Y": "ष्",
    "Z": "ढ",
    "[": "इ",
    "\\": "्\u200c",
    "]": "उ",
    "^": "ॅ",
    "_": "द्द",
    "`": "्र",
    "a": "ा",
    "b": "ब्",
    "c": "च्",
    "d": "द",
    "e": "ए",
    "f": "फ",
    "g": "ग्",
    "h": "ह",
    "i": "ि",
    "j": "ज्",
    "k": "क",
    "l": "ल्",
    "m": "म्",
    "n": "न्",
    "o": "े",
    "p": "प",
    "q": "थ्",
    "r": "र",
    "s": "स्",
    "t": "त",
    "u": "ु",
    "v": "व्",
    "w": "द्ध",
    "x": "क्ष्",
    "y": "य्",
    "z": "ठ",
    "}": "ऊ",
    "~": "त्र",
    "š": "ई",
    "œ": "ह्र",
    "¸": ",",
    "Æ": "?",
    "Ë": "क्र",
    "Ì": "कृ",
    "É": "रु",
    "Ó": "ख़",
    "Ô": "फ़",
    "Ð": "ँ",
    "0": "0",
    "1": "1",
    "2": "2",
    "3": "3",
    "4": "4",
    "5": "5",
    "6": "6",
    "7": "7",
    "8": "8",
    "9": "9",
    "\u00a0": " ",
    " ": " "
  },
  "u2lExtra": {
    ":": ":",
    "ः": ":"
  }
};
  if (typeof module !== 'undefined' && module.exports) module.exports = font;
  else (root.GujFonts = root.GujFonts || {})[font.id] = font;
})(this);
