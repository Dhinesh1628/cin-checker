# How AI was used

Written by Claude Code from the session itself. The unedited chat is the full record.

## How the work went

1. **First version.** The assignment brief was pasted in. Claude researched the format and built a plain JavaScript page, which was published to GitHub Pages.
2. **Second version.** A detailed product spec replaced it: navy palette, React and TypeScript, a results dashboard, filters, a format guide and Vercel. The research and tricky cases carried over.
3. **Interface pass.** Asked to improve the design as a senior UI/UX designer, Claude reviewed its own screens, then added live reading beside the input, turned the counts into the filters, and moved corrections into the rows.
4. **Visual redesign.** The user found the page too simple and noticed "CIN Checker" twice in the menu bar. Claude removed the repeat and moved the live reading into a large midnight header.

## Research

- Several guides were compared, then uncommon codes were checked by searching for real companies that use them.
- A plain list of states would have rejected real companies such as Whirlpool of India (`PN`) and LMW (`TZ`).
- A search for the new 2026 registrar codes found real CINs using `MR`, `UW` and `WR`.

## Where the build differs from the spec

| Spec | Built | Why |
| --- | --- | --- |
| `FLC` is a financial lease company | Public subsidiary of a foreign company, with a note | Most guides read say this |
| `GAP` and `GAT` are General Association | Limited by guarantee | Real chambers of commerce use these codes |
| 36 state codes | 47 codes | The extra ones appear in real CINs or published guides |
| Framer Motion where useful | CSS animation | The motion is small enough not to need a library |

## Mistakes AI made, and how they were caught

| Mistake | How it was found | Fix |
| --- | --- | --- |
| `L17110MH1973PLC019786 9` was accepted as valid. The stray 9 was treated as unrelated text. | Running about 40 awkward inputs through the first parser and reading each answer | Rejected, with a test |
| A 3,000-character line pushed the first version's page sideways. The wrapping rule was overridden by a more specific one. | Pasting it into the page and measuring the page width | Corrected the rule |
| `AA-4321` was blamed on its dash instead of its length. | Two unit tests failed | The hyphen is now allowed where letters meet digits |
| At 768px the format diagram made the page scroll sideways. | Measuring the page at each screen width | The diagram stacks below 1024px |
| After decoding, the page did not reliably move to the results. | Measuring where the results heading ended up | It now scrolls after React has drawn the results |
| The first contrast check reported dozens of failures that were not real. It measured colours halfway through the theme change. | The numbers made no sense next to the screenshots | Re-measured with transitions off: 308 text elements, none below 4.5:1 in either theme |
| Using a correction from the keyboard sent focus back to the top of the page, because the button removed itself. | Pressing it with the keyboard and checking what had focus | Focus moves to the corrected row |
| "CIN Checker" appeared twice side by side, as the product name and as a menu link. | The user noticed it | The link was removed. The product name leads back to the checker |
| In the large live reading, the input card jumped by up to 27px as some numbers were completed. | Measuring the header height for 14 different inputs | On laptop screens the header now reserves the space |
| Clicking "Try sample data" right after "Clear all" could leave the page away from the results. An earlier smooth scroll was still running. | An odd reading in a scripted check, then repeating it with short and long pauses | Returning to the input is now instant |
| On a line with a CIN and `AAB4321`, the suggested fix dropped the second number without saying so. | Running about 55 awkward inputs and reading each answer | Both are kept. If the rest of the line looks like a mistyped identifier, no fix is offered |
| At 320px the right edge of the input box was cut off. The page width check missed it, because the card hides what overflows. | Measuring each element instead of the page | The card can now shrink |
| Undo after "Clear all" replaced anything typed since, and did not bring the results back. | A scripted check that typed before pressing Undo | Typing removes the Undo offer, and Undo restores the results |
| The README asked for Node 20, but the tests need 22.12. | Reading the requirements of the installed packages | Corrected |
