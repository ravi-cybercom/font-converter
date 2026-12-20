"""Write a js/fonts/*.js data file from a JSON font description.

Usage: python3 tools/write-font.py font.json js/fonts/name.js "comment line" ["comment line" ...]
"""
import json, sys

def main():
    src, dst = sys.argv[1], sys.argv[2]
    notes = sys.argv[3:]
    font = json.load(open(src, encoding='utf-8'))
    lang = ' (Hindi)' if font.get('lang') == 'hi' else ''
    head = ['/* Font data for %s%s.' % (font['name'], lang)]
    head += [' * ' + n for n in notes]
    head += [" * Code table decoded by black-box observation of Pramukh Font Converter's public demo (see docs/HOW-IT-WORKS.md).",
             " * l2u: legacy code point -> Unicode. '@REPH' marks the post-base reph glyph; '@REPH+X' a reph combined with X.",
             ' */']
    body = json.dumps(font, ensure_ascii=False, indent=2).replace('\n', '\n  ')
    js = '\n'.join(head) + '\n(function (root) {\n  var font = ' + body + ''';
  root.GujFonts = root.GujFonts || {};
  root.GujFonts[font.id] = font;
  if (typeof module !== 'undefined' && module.exports) module.exports = font;
})(typeof window !== 'undefined' ? window : this);
'''
    open(dst, 'w', encoding='utf-8').write(js)

if __name__ == '__main__':
    main()
