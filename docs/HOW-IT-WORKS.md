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

## The other Gujarati fonts

These were added to follow the four most used fonts. Their tables were read from
the fonts themselves: every code in the font file was drawn on a chart and each
drawing was read as Gujarati. No other converter's tables were copied.

| Table | Read from | Also used for |
|---|---|---|
| `lmg-arun.js` | LMG Arun | LMG Laxmi, Manoj, Paras, Rupen |
| `terafont-varun.js` | Terafont Varun | Terafont Akash, Trilochan |
| `terafont-kinnari.js` | Terafont Kinnari | Terafont Chandan |
| `harikrishna.js` | Hari | Harikrishna, Ghanshyam, Nilkanth, Nil, Yogi, Amrut, Ankit, Fancy, Muni, Pragji, Sugam, ViragB |
| `gopika.js` | Gopika | |
| `kap-127.js` | KAP 127 | |
| `eklg-13b.js` | EKLG-13B | |
| `gopika-two.js` | (already here) | Title Two, SMS Alok Two |
| `bharti-gopika.js` | (already here) | Gopika Two (Arpita), the second version of Gopika Two |

How sure each shared layout is, as marked in `js/fonts/families.js`:

* `glyphs`: the font file was drawn and compared code by code with the table's font.
* `subset`: only part of the font file was found (Title Two 9 codes, SMS Alok Two
  34); those codes match.
* `published`: named in a published list of fonts sharing the layout (for the
  Harikrishna fonts, anirdesh.com/gujarati/harikrishna-template.php), but the
  font file itself was not available. Yogi, Pragji and LMG Rupen were checked on
  the reference demo and match.

Checks: converted text was drawn in the real LMG Arun, Terafont Akash, Hari,
Kap 127, Gopika and EKLG-13B fonts and read back by eye. The Terafont letters
agree with the MIT licensed ankitpipalia/terafont-trilochan-converter test set;
the differences are punctuation and joined letters with two drawings.

The last 3 of the reference's 20 free Gujarati conversions were used for the
check above, so all 20 are now used. Its limit was not worked around, and the
REA tool was not needed: the reference converts on its server, so there is no
code to read.

### Checked against anirdesh.com

anirdesh.com has its own converters for the Harikrishna fonts (hari-to-unicode.php and
unicode-to-hari.php). 3,808 syllables were run through both converters, and every
difference was settled by drawing the codes in the real Hari font. None of its code is
used here.

Corrected in this converter:

| Code or rule | Before | Now |
|---|---|---|
| `Ù` | દ્ન | દ્ગ (same drawing as Gopika Two `N`) |
| `Û` | દ્ધ | દ્ઘ |
| `Ë` | not known | ચ્ચ (same drawing as Shree Dev `ƒ`) |
| Sugam `õ` `à` `Ú` `å` | as Harikrishna | ક્ર સ્ર દૃ ફ્ર, on that site's word: no Sugam font file was found |
| િ over a half letter + letter | `(` | the wider `I` |
| ્ર under ક ફ, and under છ ઝ ળ હ | `\` | `|`, and `^` |
| ર્ીં, ર્જી | `)†`, `J<` | `…`, `j„` |

Kept as it was, because the drawing or the round trip shows that site is wrong: `Ø` is દ (it
gives દ્ર); `"` and `'` are ’ and ‘; `ú` ૐ, `ˆ` ૅ, `»` ્ન and `Å` શ્ are left unread there; its Hari to
Unicode page loses the reph on joined letters (`x<` ર્ક્ષ), and its Unicode to Hari page
writes ર્શ્ર as ર્વ્ર, ર્સ્ર as ર્ષ્ર, ર્હ્ર as ર્સ્ર, leaves ( ) as they are, which the font draws as િ and ી, and puts a stray `\` in ક્ષિ and દ્વિ. Its three
Hindi fonts (Narayan, Sarjudas, Uttam) come out in Gujarati letters, and Hindi Unicode text is not converted at all.
In the final run its two pages lost 278 of the 3,808 syllables on a round trip; this converter lost none.

### Rules corrected in every font

The same check showed gaps in the shared engine, for Gujarati and Hindi alike:

* િ or a reph typed around a visible halant now covers the whole cluster: િ + દ્ + ગ is દ્ગિ, not દિ્ગ.
* A word-final halant (જગત્, जगत्) is written as the full letter + the halant sign, not as a cut-off half letter.
* Quotes, dashes and brackets that a font has no key for are written with the nearest
  sign it has. Before, they came out as letters (`"` drew ष् in Kruti Dev). For Agra, Shusha and
  Shivaji some signs still have no known code.
* In Gopika `ì` is દ્ઘ, and in Hindi B Bharati Sangam Two `Ù` is द्घ. Both were read as દ્ધ / द्ध.

### One key for a letter and a digit

Terafont, LMG and Kap type ૨ and ર with one key, and ૫ and પ with another
(`digitLetters`). The key is a digit inside a number (૨૦૨૫, ૧૨/૦૫) and a letter
elsewhere. A number made only of these keys (૨૫) is read as a number, except પર,
which is a common word, so ૫૨ alone comes out as પર. A single key alone stays a
letter.

### Known limits

* The EKLG-13B file has no plain ઇ, so that letter is passed through unchanged.
  EKLG 10 and 17 may differ from it and are not listed.
* Two Kap 127 codes (`Ý`, `“`) and one Hari code (`Ë`) draw signs that could not
  be read with certainty. They are passed through unchanged.
* The other fonts' files are not in `fonts/`, so the left box shows them only on
  a computer that has the font. The conversion does not need the font.

### Not added yet

These fonts on the reference's list have no font file or published layout to work
from: AA Sulekh, Akashganga, Amiga Krishna, Akruti Guj Shyama, Akruti Office
Shyama, APS GJ Krishna, Apurva Med, Asdigital, ChandraB, Chitra, Clig 001, EKLG
10, EKLG 17, Gandharv, the Avantika fonts, the Krishna fonts, GJW TT Piyush,
Giridhar, Gopika version 2, Gopika English, Govinda, Gujarati Lys, Guj_OS, Gurjar
2000, Gurjari, Hitarth, Kalakar Guj 9, Kalapi, Mani, MG Kaustubh, MMS Chitra, Mon
Guj 3, Nayan, Nita, Pramukh, Prompt, Sandesh, Saral, Sarika, Shefali, Shirshak,
Shree Guj 763, Shree Guj7 769, SMS Maruti, Suchitra, Vakil, VDGGJ and Vijaya. With
a font's file, its table can be read the same way.

## Showing the left box in the font

`css/style.css` loads `fonts/Sulekh_Gujarati.ttf`, `fonts/Bharti_Gopika_Gujarati.ttf`,
`fonts/Gopika_Two.ttf` and `fonts/Sulekh_Hindi.ttf` for those four fonts, and
`fonts/Bhujmandir_Hari.ttf` (Bhujmandir Hari) for the right box. That font has
both Gujarati and Devanagari letters, so it shows Gujarati and Hindi Unicode text. The
font files belong to their makers (Sulekh Softwares, Oasis Systems and Bhuj
Mandir, as their name tables say) and were added at the project owner's request. If a file is missing, the page falls back
to a copy of the font installed on the computer.

Shree Guj 768 is shown with `fonts/Shree_Guj_3313.ttf` (SHREE-GUJ7-3313P, Modular Infotech),
supplied by the project owner. Its glyphs were drawn and compared with the 768 table: the
letters match, except on `¶ ‘ ’ “ ”`, which `unicode-range` in the CSS leaves out. Browsers
rejected the original file for a wrong cmap header, so it was re-saved with fontTools; the glyphs are unchanged.
In the same way Shree Dev 0714 is shown with `fonts/Shree_Dev7_0702.ttf` (SHREE-DEV7-0702), which differs on `³ ¶ ‘ ’`.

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
* A dead letter at the end of a word is the full letter + halant
  (क् = `»z`, `ÜìU`, `H²$`), as the reference does.
* `l2uSeq`: a code pair read as one letter (Sangam `§ü` = ई, Shree `B©` = ई).
* `merges`: ए + े = ऐ (Sulekh and Sangam type ऐ that way).
* In Sulekh, when a reph sits on a syllable that ends in ं, the anusvara goes on
  the reph glyph (कार्यों = `»âÒíõ`), as the reference does.

## The other Hindi fonts

The Hindi demo conversions were already used up, so none of these fonts was run on
the reference. Their tables come from the fonts themselves: every code was drawn on
a chart and read as Hindi.

| Table | Read from | Also used for |
|---|---|---|
| `hi-kruti-dev-010.js` | Kruti Dev 010 | Kruti Dev 020, 040, 050, 060, 080, 140, DevLys 010, 020, 030, Agra |
| `hi-chanakya.js` | Chanakya | |
| `hi-walkman-chanakya.js` | Walkman Chanakya | |
| `hi-dv-tt-surekh.js` | DV TT Surekh | DV TT Yogesh, DV TT Ganesh, DVB TT Yogesh EN, DV Shree 0709 |
| `hi-shusha.js` | Shusha's character map and krutiextract | Shusha 02, 05, Shivaji 01, 02, 05 |
| `hi-shree-dev-0714.js` | (already here) | Shree Dev 0708, 0709, 0710, Shree Dev7 0708, 0709, 0712 |

`js/fonts/families.js` marks how sure each shared layout is:

* `glyphs`: the font file was drawn and compared code by code.
* `chart`: only a published character map of the codes `!` to `z` was compared
  (Agra, DV TT Yogesh, DVB TT Yogesh EN, Shusha 02 and 05, Shivaji 01, 02, 05). For
  Agra the codes above `~` are passed through unchanged. For the Shusha and Shivaji
  fonts they are assumed to match krutiextract's Shusha table.
* `published`: named in a published list only (Shree Dev 0708, DV TT Ganesh).

### The Kruti Dev fonts are not identical

The letters on the ordinary keys are the same, but some codes differ, mostly numbers:

| Font | Number keys draw | Codes from `ƒ` on draw |
|---|---|---|
| Kruti Dev 010, DevLys 010 | 123 | १२३ |
| Kruti Dev 020, DevLys 020 | १२३ | ॉ then १२३, one code later |
| Kruti Dev 040, 060 | 123 | १२३ |
| Kruti Dev 050 | १२३ | joined letters |
| Kruti Dev 080, 140 | १२३ | 123 |
| DevLys 030 | १२३ | १२३ |

The other differences (for example `Ä` is ध in 020 and घ elsewhere, `«` is िं in
040 and 140) are listed with each font in `families.js`.

Chanakya and the DV fonts have spacer codes that are typed after wide letters such as
क and फ (`·¤`, `Eò`). They are ignored when reading and written back when converting to
the font, with signs such as ु placed before them (`EÖò` = कु).

Checks: converted text was drawn with the real glyphs of Kruti Dev 020 to 140, DevLys
020 and 030, Chanakya, Walkman Chanakya, DV TT Surekh, DV Shree 0709 and Shree Dev
0709 and read back by eye.

### Known limits

* Shusha, Shivaji, Agra, Chanakya and DVB TT Yogesh EN are given English numbers, so
  १२३ typed into them comes back as 123.
* The Shivaji character maps show no । key, so । is left as it is.
* In the Kruti Dev 140 file that was checked, ष् is drawn very narrow. The code is right.
* In DV Shree 0709 the dot of ज़ and ख़ sits a little to the right.
* A few codes could not be read and are passed through unchanged: `Ú` and `ð` in
  Kruti Dev 010, 15 in Walkman Chanakya, 12 in Chanakya and 4 in DV TT Surekh.

### Not added yet

No usable font file or openly licensed table was found for: Aditi, Ajay, Akhil, Akruti
Dev Priya, Aman, Amar, Amar Ujala, Amit, Ankit, Anmol, Annapurna, Anubhuti, the APS DV
fonts, Arjun, Aryan 2, Aseem, Atam, B Bharati Kautilya, Sahaj Two and Shweta Two,
Bharatvani, Bhaskar, Dipti 019, DV Divya, DV Divya E, DV ME Shree 0701, Gem Light, Hemant,
HT Chanakya, Jagran, Kautilya, Krishna, Kundli, Liza, the Marathi fonts, MH Purvi, the
Millennium fonts, New Delhi, Pushti Mohan, Richa, Saral, Sarjudas, SMS Kautilya, Subak,
Yogesh Web, and the second versions of Chanakya, Shivaji and
Shree Dev 0714. DV ME Shree 0709 is probably the DV Shree 0709 listed here, but that is
not confirmed. Fonts called DVW TT Surekh or SD TT Surekh should be tried with DV TT
Surekh; their files were not checked.

## Known differences from the reference

* The `"` key of Sulekh and Shree draws ‘, so "ખરું" is written with “ ” or ‘‘ ’’. The reference leaves `"`, which prints as ‘ખરું‘.
* The reference reads `Ù` in B Bharati Sangam Two as द्ध. The font draws द्घ.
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

On both language tabs and in PDFs, `chooseFont` adds caution, since there are many
similar fonts: the font already picked stays if the text reads well in it, the
best font must beat every font that would give a different text, and a font
outside the most used ones needs at least 40 letters. When in doubt the picker is
left alone.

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

