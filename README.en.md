<div align="center">

<img src="icons/icon-512.png" width="112" alt="">

<h1>General Tolerance Calculator (gentol-calc)</h1>

<p><b>A web tool that shows the general tolerance that applies to a dimension without a tolerance indication, and the thickness tolerances of metal sheet.</b><br>
Enter one dimension and choose a standard to get the ± value, the limits and the values for other classes, with the matching cell highlighted in the lookup table.</p>

<p>
<a href="https://kotaooka.github.io/gentol-calc/en/"><b>Open the web app</b></a> ·
<a href="https://kotaooka.github.io/qc-workbench/en/"><b>QC Workbench</b></a> ·
<a href="#features"><b>Features</b></a> ·
<a href="#verification"><b>Verification</b></a> ·
<a href="README.md" lang="ja"><b>日本語</b></a>
</p>

<p>
<a href="https://github.com/kotaooka/gentol-calc/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/kotaooka/gentol-calc/test.yml?branch=main&style=flat&label=tests" alt="tests"></a>
<img src="https://img.shields.io/badge/PWA-offline-1d5c96?style=flat" alt="PWA offline">
<a href="LICENSE"><img src="https://img.shields.io/github/license/kotaooka/gentol-calc?style=flat&color=1d5c96" alt="License"></a>
</p>

<p>
<img src="docs/screenshots/en-main.png" width="800" alt="Screen: results for a 25 mm machined dimension">
</p>

</div>

- No installation needed: open it in your browser.
- **Your data and files never leave this device.** All calculations run in your browser.
- The fonts (BIZ UDPGothic, IBM Plex Mono) are loaded from Google Fonts, so opening the page connects to Google's servers.
- Your inputs are saved in this browser and restored the next time you open it.
- Once opened, it **works offline**. You can also add it to your phone or PC as an app.

## Features

It works in three steps.

1. **Enter a dimension**: type just the number, and for machining choose "Length", "Edge C / R" or "Angle" with the buttons (the phone's numeric keypad is enough). Symbols such as `C0.5`, `R3`, `30°` and `φ8` are also read
2. **Choose a standard**: even before you choose, each standard's button shows the tolerance for that dimension and the conditions used (class, material, width, etc.). Standards whose range does not cover the dimension are dimmed
3. **See the results**: the ± value and limits, how to write the drawing note, and the values for other classes and categories. Select a class value to switch to it; change material, width and other conditions just below

On a phone, choosing a standard scrolls to the results. On a PC-width screen, the dimension and standards are on the left and the results on the right.

<p align="center"><img src="docs/screenshots/en-mobile.png" width="300" alt="Phone screen (plastic moldings, dark theme)"></p>

| Standard | Conditions to choose |
|---|---|
| Machining: JIS B 0405 (ISO 2768-1), JIS B 0419 (ISO 2768-2) | Tolerance class f / m / c / v (fine, medium, coarse, very coarse) and H / K / L. For angles, the length of the shorter side |
| Metal stampings: JIS B 0408 | Blanking / bending and drawing, class A / B / C |
| Sheared sheet metal: JIS B 0410 | Sheet thickness, class A / B (cut width; straightness and perpendicularity also shown) |
| Plastic moldings: DIN 16901 general tolerances | Material (tolerance group 130 to 160), dimension type A / B |
| Castings: JIS B 0403 | Casting tolerance grade CT1 to CT16, wall thickness or not |
| Rubber products: ISO 3302-1 | Molded M1 to M4 (F / C), extruded sections E1 to E3, cut lengths L1 to L3 |
| Cold-rolled steel sheet: JIS G 3141 (cold-reduced carbon steel sheets and strip) | Table A / B, width |
| Cold-rolled stainless steel sheet: JIS G 4305 (cold-rolled stainless steel plate, sheet and strip) | Sheet / strip, standard / symbol ET, width |
| Aluminum sheet: JIS H 4000 (aluminium and aluminium alloy sheets, strips and plates) | Cold / hot rolled, alloy category, width |
| Aluminum extrusions: JIS H 4100 (aluminium and aluminium alloy extruded profiles), wall thickness | Alloy group, ordinary / special grade, circumscribing circle diameter, solid part / wall enclosing a hollow |

- For machining, it also lists the general geometrical tolerances set by that length (straightness and flatness, perpendicularity, symmetry, circular run-out)
- For metal stampings, it adds the value for the other process (blanking or bending and drawing) in the same class. For sheared sheet metal, the dimension is looked up as the cut width, and the straightness and perpendicularity for that length are listed too
- Dimensions outside the range of a standard, and combinations with no value in the table, are shown with the reason
- "Copy results (for Excel)" copies the result in a form you can paste straight into Excel
- The "Lookup tables" section at the bottom shows the tables of the chosen standard and highlights the column for the dimension, the row for the chosen class and the cell where they meet (closed on phones; select "Show" to open)

![Lookup tables](docs/screenshots/en-tables.png)

## Calculation definitions

Nothing is calculated: the tool looks up the tolerance for the dimension range in the table of the chosen standard. A dimension exactly on a boundary goes to the "up to" side (the smaller range). The standards and tables used, the sources of the values and how they were checked are listed in [docs/sources.md](docs/sources.md) (in Japanese).

## Notes on use

The table values were **compiled from published materials (manufacturers' technical data, excerpts of standards, revision drafts, etc.), not from the standard documents**. How each table was checked is shown under it, and values that are not fully verified are marked **△** on the standard's button and in the results. Check △ values against the standard before using them on drawings or for acceptance decisions.

- The English version uses the same JIS tables as the Japanese version. JIS B 0405 and JIS B 0419 are identical to ISO 2768-1 and ISO 2768-2. JIS B 0403:1995 corresponds (with modifications) to ISO 8062:1994, which has been withdrawn. The current ISO 8062-3 uses casting tolerance grades (DCTG) and has not been compared with these tables, so check which standard the drawing calls for. JIS B 0408 and JIS B 0410 have no corresponding international standard
- **JIS B 0408 and B 0410** values are from the 1991 editions. Whether these are the current editions has not been confirmed
- **DIN 16901** has been withdrawn (DIN names DIN 16742 as its successor). It is included for parts whose drawings still call out DIN 16901. Tolerances for directly entered dimensions (total ranges for 110 to 160) are not included because the sources had many reading errors
- **JIS H 4000** values are from the 1999 edition and have not been checked against the current 2022 edition. Hot-rolled category 2 is not included: its table was replaced in the 2017 amendment and the new values could not be found
- **JIS G 4305**: the table for symbol ST is not included because no source with its values could be found
- **VDI 2005** (rubber parts) is not included because no source could be found to check its tolerance tables

The list of sources and the details of how each table was checked are in [docs/sources.md](docs/sources.md). If you check a value against the standard and find a difference, report it in an Issue.

## Verification

The table values are kept in `js/tables.js` with checking tests (run by GitHub Actions on every push).

- The number of rows and columns of each table, and the order of the dimension ranges
- Values widen with dimension and class (casting tolerances in both directions)
- The order between DIN 16901 groups, and representative values checked against the sources
- English version: every Japanese text in the page and scripts has a translation, the generated English page matches the Japanese page, no Japanese is left in the English version, the placeholders ({0}, etc.) match the translations, and all table headings and notes come out in English

## For developers

The file structure, tests and release steps are in [docs/development.md](docs/development.md) (in Japanese).

## License

[MIT License](LICENSE)
