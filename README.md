# FileSure CIN Checker

Decode and validate Indian Corporate Identity Numbers (CINs) and LLP Identification Numbers (LLPINs).

**Live: https://cin-checker-umber.vercel.app**

A take-home project made for FileSure. Not an official FileSure or MCA service.

## What it does

- Checks up to 500 identifiers at once, one per line, with CINs and LLPINs mixed.
- Shows the line you are on in large type and decodes it as you type, part by part. A half-typed number is not called an error.
- Shows listing status, state, year, company type and registration number for each CIN.
- Lists every problem with an invalid identifier: where it is, what was expected and what was received.
- Offers a correction beside the problem when exactly one is possible. It never changes the list by itself.
- Filters, searches, copies and exports to CSV.
- Works by keyboard, on phones, and in light and dark appearance.
- Runs entirely in the browser. Nothing you paste is sent anywhere.

## Limits

- **Valid means correctly formed.** It does not prove that a company exists or is active. That needs MCA records.
- **No official code list was found.** The codes come from published guides. Most of the less common ones were checked against real companies' CINs.
- **`DC` and `ME` come from one guide only.** These are the new Delhi II and Nagpur registrar offices.
- **`FLC` is disputed.** Most guides we read say public subsidiary of a foreign company, some say financial lease company. The app uses the first and shows a note.
- **The industry code is shown but not translated.** Its meaning depends on which edition of the national industry list was in use.
- **A state code is the jurisdiction when the CIN was issued.** State boundaries have changed since.

## CIN format

`L 17110 MH 1973 PLC 019786`

| Characters | Segment | Rule |
| --- | --- | --- |
| 1 | Listing | `L` listed, `U` unlisted |
| 2–6 | Industry code | Five digits |
| 7–8 | State | A known code. Some name a registrar office: `PN` is Pune, `TZ` is Coimbatore |
| 9–12 | Year of incorporation | 1850 (India's first companies law) to this year |
| 13–15 | Company type | Three letters. An unknown code needs review |
| 16–21 | Registration number | Six digits, not all zeros |

## LLPIN format

Three letters and four digits, with an optional hyphen: `AAB-4321` or `AAB4321`. It does not encode a state, year or listing status, and the app says so.

## How validation works

1. Whitespace at the ends is removed and letters are upper-cased. Nothing inside is touched.
2. The text is recognised as a CIN, an LLPIN, or neither. PAN, GSTIN, DIN and FCRN numbers are named when they are pasted by mistake.
3. Each segment is checked separately, so all problems are reported together.
4. The result is one of three:
   - **Valid:** every segment passes.
   - **Needs review:** the format is right, but the company type is unknown, or a private company is marked as listed.
   - **Invalid:** at least one segment is wrong.

## Technology and structure

React, TypeScript (strict), Vite, Tailwind CSS and Lucide icons. Tests use Vitest. Animation is plain CSS, so there is no animation library.

| Folder | Contents |
| --- | --- |
| `src/lib` | Validation, code dictionaries and CSV export. No UI code |
| `src/hooks` | State for the checker, messages and screen size |
| `src/components` | The interface |
| `tests` | Unit tests |

## Install and run

Needs Node 22.12 or later.

```
npm install
npm run dev
```

## Tests

```
npm test
npm run typecheck
```

There are 91 unit tests, including 17 CINs of real companies found during research. They cover each segment, wrong lengths, look-alike characters, mixed and duplicate lists, the batch limit and CSV safety.

## Deployment

Live on Vercel at https://cin-checker-umber.vercel.app. To deploy your own copy:

```
npm run build
npx vercel --prod
```

No environment variables are needed.

## AI use

Built with Claude Code. [AI-NOTES.md](AI-NOTES.md) covers the decisions and the mistakes that were caught.

## Sources

- [Falcon Ebiz: CIN format and state codes](https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html)
- [EazyReach: CIN decoder](https://eazyreach.app/cin-number-search)
- [Ofin Legal: CIN and LLPIN lookup](https://ofinlegal.com/tools-calculators/cin-llpin-lookup/)
- [CorpIntel: how LLPIN, CIN and FCRN differ](https://corpintel.io/blog/llpin-cin-fcrn-identifier-differences)
- [IBC Laws: MCA notification S.O. 4850(E) on new registrar offices](https://ibclaw.in/establishment-of-rocs-under-companies-act-2013-mca-notification-no-so-4850e-dated-23-10-2025/)
