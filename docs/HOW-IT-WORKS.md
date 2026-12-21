# How the converter works

This page explains how the Gujarati (Sulekh, Bharti Gopika, Shree Guj 768) and
Hindi (Sulekh, B Bharati Sangam Two, Shree Dev 0714 version 1) conversion was
worked out, and the rules the engine (`js/converter.js`) follows.

## What is this project's own

- The engine in `js/converter.js` and its rules (reph, half letters, i sign
  order, nukta, tails), written from scratch.
- The page, its design, and the PDF file tab.
- The Gopika Two table, built from the font file's own glyphs.

The other character tables were decoded by watching the reference converter's
public demo, as described below. Character tables like these follow from the
fonts themselves, so any correct converter for these fonts gives the same
output. The raw probe inputs and outputs are kept in `docs/research/` as the
record of that work.

## How the logic was found

The reference converter (pramukhfontconverter.com) does its conversion on its
server, so there was no code to read. Its free demo allows 20 conversions of up
to 200 characters each. The logic was studied only by watching what the demo
returns for carefully chosen input, as the REA guide recommends for a feature
whose source you can't see: observe the behaviour, record the evidence, then
build your own version. No code or files from the reference site were copied.

17 of the 20 demo conversions were used:

| Step | Tries | What it gave |
|---|---|---|
| Unicode sample → each font | 3 | Which codes the reference picks for vowels, matras, reph, conjuncts, digits |
| Every code 0x21–0xFF and the Windows‑1252 range → Unicode, per font | 6 | The character table of each font |
| Codes still unclear, each typed next to a known letter (`»X`, `Xf`, `XL`) | 3 | Exact meaning of the codes the sweep could not place, plus reordering checks |
| Fresh Unicode text → each font | 3 | Confirmed the engine matches the reference; fixed 4 small choices |
| Fresh legacy text → Unicode (Sulekh, Shree) | 2 | Confirmed the reverse direction |

The raw inputs and outputs are kept in `docs/research/`. The page that shows the
result collapses repeated spaces, so codes that convert to nothing shifted the
output; `tools/align.py` lines the codes up again using the codes already known
from the Unicode samples.

## Font tables

Each file in `js/fonts/` holds one font:

* `l2u` maps every legacy code point to Unicode. Special values:
  * `@REPH` is the reph glyph (the ર્ that sits on top). Legacy text types it
    **after** the letter and its vowel signs.
  * `@REPH+ી`, `@REPH+ં` and similar are reph glyphs fused with a sign.
  * `િ`, `િં`, `ર્િ`, `ર્િં` are pre-base glyphs. Legacy text types them
    **before** the letter they belong to.
  * An empty value means the code shows nothing.
* `prefer` says which code to use when several codes look the same.
* `stem` is the ા‑shaped stroke that turns a half letter into a full one
  (Sulekh `â`, Bharti Gopika `k`, Shree `p`).
* `halant`, `raRound`, `matraSeq`, `vowels`, `exclude`, `u2lExtra` cover the
  remaining font-specific choices.

## Legacy → Unicode

1. Replace every code with its Unicode value.
2. A half letter + the ા stem becomes the full letter (`ûk` → ક્ષ in Bharti
   Gopika). A half letter + a glyph that is the stem with a sign on top becomes
   the full letter with that sign (Sulekh `bí` → બે, since `í` is ા + ે). A half
   letter followed by a ્ય or ્ર sign keeps one halant.
3. Vowel signs typed in parts are joined: ા + ે → ો, ા + ૈ → ૌ, ા + ૅ → ૉ.
4. A pre-base i sign moves after the consonant cluster that follows it
   (`rf` → કિ). If the glyph also carries reph, ર્ goes in front of the cluster.
5. A reph glyph moves ર્ in front of the cluster before it, skipping the vowel
   signs typed in between (`fkÞkuo` → કાર્યો).
6. Independent vowels typed as અ + sign are joined: અ + ા → આ, આ + ે → ઓ,
   અ + ૈ → ઐ, આ + ૅ → ઑ and so on.
7. ASCII digits become Gujarati digits. An explicit halant comes back with a
   zero-width non-joiner (`ખડ્‌ગ`), the same as the reference.

## Unicode → Legacy

The text is split into syllables: optional reph, consonant cluster, vowel signs,
then ં / ઁ / ઃ. For each syllable:

1. If the syllable has િ, the pre-base code goes first. Fused forms are used
   when the font has them: િં, reph + િ, reph + િં. In Shree, reph + િ + ં is
   written as `r` + letter + reph-with-anusvara, as the reference does.
2. The cluster and its signs are matched against the font's pieces, longest
   first, so ligatures win (ક્ષ, શ્ર, દ્ધ, રુ, જા, ીં …).
   * A conjunct the font only has as a half form is written half form + stem.
   * A letter + ્ર uses the ra sign; ટ ઠ ડ ઢ take the rounded ra sign.
   * A letter with no half form before ય or ર takes the ્ય / ્ર sign, and
     before any other letter takes a visible halant.
   * ક્ય is written ક્ + ્ય in Bharti Gopika and Shree, as the reference does.
3. Vowel signs follow. Fonts that build ો ૌ ૉ from parts get the parts.
4. Reph goes last, fused with the final sign when the font has such a glyph.
5. Gujarati digits become ASCII digits. Text that is not Gujarati is left as is.

## Gopika Two

Gopika Two was added after the demo conversions were used up, so it was not
probed on the reference. Its table was built from the Gopika Two font file: every
code was drawn in Gopika Two and in a font with the Bharti Gopika layout, side by
side, and compared. The layout is the Bharti Gopika one (which was checked
against the reference), with these differences:

| Code | Bharti Gopika | Gopika Two |
|---|---|---|
| `k` | ા stem | ં |
| `t` | ં | ા stem |
| `Œ` | ત | દ |
| `‚` | સ | ત |
| `Ë` | દ | સ |
| `¶` | (nothing) | ય |

So in Gopika Two કા is `ft`, કં is `fk` and કો is `ftu`. Converted text drawn in
the Gopika Two font reads correctly. The reference lists Gopika Two version 1 and
version 2; how the two versions differ has not been checked yet.

## Showing the left box in the font

`css/style.css` loads `fonts/Sulekh_Gujarati.ttf`, `fonts/Bharti_Gopika_Gujarati.ttf`,
`fonts/Gopika_Two.ttf` and `fonts/Sulekh_Hindi.ttf` for those four fonts, and
`fonts/Bhujmandir_Hari.ttf` (Bhujmandir Hari) for the right box. That font has
both Gujarati and Devanagari letters, so it shows Gujarati and Hindi Unicode text. The
font files belong to their makers (Sulekh Softwares, Oasis Systems and Bhuj
Mandir, as their name tables say) and were added at the project owner's request. If a file is missing, the page falls back
to a copy of the font installed on the computer.

## Hindi

The Hindi page of the reference has its own 20 demo conversions. All 20 were
used:

| Step | Tries | What it gave |
|---|---|---|
| Unicode sample → each font | 3 | Codes for vowels, matras, reph, conjuncts, nukta, digits |
| Code sweeps → Unicode | 6 | The character table of each font |
| Unclear codes next to a known letter (`¹X`, `_X`), plus contexts | 3 | The codes the sweeps could not place |
| Every consonant and some conjuncts → each font | 3 | Which letters take a separate hook glyph, and dead letters |
| Fresh Hindi sentence → each font | 3 | Confirmed the engine matches the reference |
| Fresh Shree legacy text → Unicode | 1 | Confirmed the reverse direction (identical) |
| Nukta check, Sulekh | 1 | Confirmed the one difference listed below |

Raw inputs and outputs are in `docs/research/hindi/`.

Devanagari has the same layout as Gujarati, 0x180 code points apart, so the Hindi
fonts (`"script": "devanagari"`) run through the same rules: the engine shifts
the text into the Gujarati block, converts, and shifts it back. क़ to य़ are first
written as letter + nukta. A few extra font options cover what the Hindi fonts do
differently:

* `tail` / `tails`: some fonts draw the right-hand part of a letter as its own
  glyph, typed last. B Bharati Sangam Two types क as `ÜU` and फ as `ÈU`; Shree
  Dev 0714 types `$` after क फ ऊ ऋ and `>` after ट ठ ड ढ. Signs below or above
  the letter (ु ू ृ े ै ं ँ, ्र, halant, reph) are typed before that glyph:
  कु = `ÜéU` / `Hw$`. `solo` signs move only when they come straight after the
  hook (Sangam कें = `ÜïU´`), and `drop` removes the hook before a sign
  (Shree ट्य = `Qç`).
* `preNukta`: Shree Dev 0714 types the nukta before its letter: ड़ = `µS>`.
* `nuktaRound`: Sangam uses `G` for the nukta under ड ढ and `$` elsewhere.
* `signAfter`: Hindi Sulekh uses a different ु / ू glyph after ह and after a
  nukta: हु = `Úç`.
* `deadFull`: a dead letter at the end of a word is the full letter + halant
  (क् = `»z`, `ÜìU`, `H²$`), as the reference does.
* `l2uSeq`: a code pair read as one letter (Sangam `§ü` = ई, Shree `B©` = ई).
* `merges`: ए + े = ऐ (Sulekh and Sangam type ऐ that way).
* In Sulekh, when a reph sits on a syllable that ends in ं, the anusvara goes on
  the reph glyph (कार्यों = `»âÒíõ`), as the reference does.

## Known differences from the reference

* The reference moves a reph glyph across a space when the glyph has no letter
  before it (for example when a stray reph starts a word). This converter keeps
  a stray reph where it is. Ordinary text is not affected.
* Hindi, Unicode → font: for a nukta letter with ि (ज़िंदगी, फ़िल्म) the
  reference writes the i sign after the letter (Sulekh ``Á`iÊ½ä``), and its own
  converter then reads that back as ज़दिंगी. This converter puts the i sign
  before the letter (``iÁ`Ê½ä``), which is how the font draws it and reads back
  correctly. This was checked on all three Hindi fonts.
* Sulekh, font → Unicode: the reference turns the hyphen `-` into a long dash
  `—`. This converter keeps it a hyphen, at the project owner's request.
* Font → Unicode: when the anusvara code comes before a vowel sign or the ra
  sign in the font text (as in some typed text and PDFs, for example શ + ં + ુ
  or ગ + ં + ્ર), the anusvara is moved after them so શું and ગ્રંથ come out right.

* Hindi Sulekh draws a space into the left side of its danda glyph, so in that
  font a word and its । look apart although the text has no space. This
  converter puts a real space before । and ।। after a word when converting
  Hindi Sulekh to Unicode (`विधाय ।`, `नमामि ।।`), and removes it again when
  converting back. The reference keeps them joined (`विधाय।`).

## Tests

`node tests/run-tests.js` checks the engine against every output observed on the
reference converter (`tests/fixtures.json`, `tests/fixtures-hi.json`) and runs a
round-trip test on `tests/corpus.txt` and `tests/corpus-hi.txt`.

## Finding the font from the text

`detectFont` (in `js/converter.js`) converts a sample of the pasted text with
each candidate font and counts faults in the Unicode it gives: vowel signs or
other marks with no letter before them, two vowel signs in a row, a virama
followed by a sign, and Latin letters left over. The font with the fewest
faults per letter wins. On the Gujarati and Hindi tabs a paste switches the
font picker to that font when it is clearly a better fit than the one picked;
the PDF tab uses it when the PDF's font names match no known font. Fonts that
share one code layout in both scripts (the Gujarati and Hindi versions of a
family) cannot be told apart this way, so each tab only chooses among its own
language's fonts. In the tests, 15-word samples made in each font are matched
to the right font every time.

## Reading PDFs

The PDF file tab uses pdf.js to get each page's text items. The items are put
back into lines by their position on the page, not by the order the PDF stores
them, since many PDFs draw every line's text first and the verse numbers at the
right afterwards. Items whose baselines are within half a line height share a
line and are read left to right; a blank line where the gap is more than 1.5 times the usual line gap
(the median for the page), and a space where two items on one line are drawn
apart. Characters a symbol font gives in the private use area (U+F020 to U+F0FF)
are moved back by 0xF000, and raw bytes 0x80 to 0x9F are read as Windows-1252,
which is how the old fonts store those letters.

Each font's real name (for example `Guj_Regular_Bold_SULEKH`) picks the
converter font, by the text it covers most. Text in an ordinary font such as
Arial is marked, and the Convert button leaves it as it is, so English words and
numbers in the PDF stay readable. If the text box is edited, the whole text is
converted with the font picked in the box.
* PDFs place the verse marks (।।) at slightly different distances from the
  word before them, so the copied text used to have a space on some lines and
  none on others. The PDF tab now puts exactly one space before every ।। that
  ends a line or comes just before a verse number (`साथ ।।`, `रूप ।।४३।।`).
  The marks after a verse number stay joined to it.

A paragraph's wrapped lines are joined into one line, so the text can be
pasted without fixing every line end. A line counts as wrapped when it runs to
the right edge of the text block (the next line's first word would not have
fitted after it) and the next line is not indented. A line still ends where a
paragraph ends, where the next line is indented, after a verse mark (। or ।।),
after a verse number (`...૪૧`), after the first half of a couplet (a line ending
with ; or , whose next line ends with a verse number),
and where the text changes between an old font and an ordinary one.

