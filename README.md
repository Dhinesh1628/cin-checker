# CIN and LLPIN checker

Paste a list of Indian company numbers (CINs) and LLP numbers (LLPINs). The page says whether each one is valid, what it means, and exactly what is wrong if it isn't.

Take-home project for FileSure. Not an official FileSure or MCA page.

## Files

| File | What it does |
| --- | --- |
| `cin.js` | Reads and checks the numbers. No page code. |
| `app.js` | Draws the results and handles the buttons. |
| `index.html`, `styles.css` | The page. |
| `tests/cin.test.js` | Tests, including 17 CINs of real companies. |

There is nothing to install or build. Run the tests with `npm test` (Node 20 or later). To open the page locally, serve the folder with any static server, for example `npx serve`.

## How a CIN is read

`L 17110 MH 1973 PLC 019786`

| Characters | Part | Rule |
| --- | --- | --- |
| 1 | Listing | `L` listed, `U` unlisted |
| 2–6 | Industry | Five digits. Not decoded, because the meaning depends on which edition of the industry list was used |
| 7–8 | State | Must be a known code |
| 9–12 | Year | From 1850 to this year |
| 13–15 | Company type | Must be a known code |
| 16–21 | Registration number | Six digits, not all zeros |

An LLPIN is three letters and four digits. It holds no state, year or listing status, so the page says so.

## Choices worth knowing

- **Valid means correctly formed.** The page can't tell whether a company exists or is active. That needs MCA records.
- **State codes are not only states.** Pune uses `PN`, Coimbatore uses `TZ`, and 2026 brought `MR`, `ME`, `DC`, `UW` and `WR`. Telangana, Odisha and Uttarakhand each have an older and a newer code.
- **No official code list was found.** The codes come from guides, and most of the less common ones were checked against real companies' CINs. `DC` and `ME` come from one guide only.
- **`FLC` is disputed.** Most guides say subsidiary of a foreign company, some say financial lease company. The page shows a note.
- **Fixes are offered only when there is one possible answer.** The page never changes a number by itself.
- **Odd but possible numbers are valid with a note**, such as a listed private company.
- **Nothing is uploaded.** All checking happens in the browser. Fonts load from Google Fonts.

## Sources

- [Falcon Ebiz: CIN format and state codes](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html)
- [EazyReach: CIN decoder](https://eazyreach.app/cin-number-search)
- [Ofin Legal: CIN and LLPIN lookup](https://ofinlegal.com/tools-calculators/cin-llpin-lookup/)
- [CorpIntel: LLPIN, CIN and FCRN differences](https://corpintel.io/blog/llpin-cin-fcrn-identifier-differences)
- [IBC Laws: MCA notification S.O. 4850(E), new registrar offices](https://ibclaw.in/establishment-of-rocs-under-companies-act-2013-mca-notification-no-so-4850e-dated-23-10-2025/)
