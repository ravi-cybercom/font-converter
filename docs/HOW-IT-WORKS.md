# How the converter works

This page explains how the Sulekh, Bharti Gopika and Shree Guj 768 conversion
was worked out, and the rules the engine (`js/converter.js`) follows.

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
   Gopika). A half letter followed by a ્ય or ્ર sign keeps one halant.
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

## Known differences from the reference

The reference moves a reph glyph across a space when the glyph has no letter
before it (for example when a stray reph starts a word). This converter keeps a
stray reph where it is. Ordinary text is not affected.

## Tests

`node tests/run-tests.js` checks the engine against every output observed on the
reference converter (`tests/fixtures.json`) and runs a round-trip test on
`tests/corpus.txt`.
