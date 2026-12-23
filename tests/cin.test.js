import test from "node:test";
import assert from "node:assert/strict";
import { checkList, STATES, CLASSES } from "../cin.js";

const YEAR = 2026;
const all = (text) => checkList(text, YEAR);
const one = (text) => {
  const r = all(text);
  assert.equal(r.length, 1, `expected one result for ${text}`);
  return r[0];
};
const good = "L17110MH1973PLC019786";

test("decodes the CIN from the brief", () => {
  const r = one(good);
  assert.equal(r.valid, true);
  assert.deepEqual(
    [r.kind, r.listed, r.state, r.year, r.type],
    ["company", true, "Maharashtra", 1973, "Public limited"]
  );
});

// Every number here belongs to a real company or LLP.
const REAL = [
  ["U72900KA2010PTC086596", "Karnataka", 2010, "Private limited"],
  ["L29191PN1960PLC020063", "Maharashtra", 1960, "Public limited"], // Whirlpool, Pune
  ["L29269TZ1962PLC000463", "Tamil Nadu", 1962, "Public limited"], // LMW, Coimbatore
  ["L99999MH1863PLC000002", "Maharashtra", 1863, "Public limited"], // Bombay Burmah
  ["U05004LD1987GOI004937", "Lakshadweep", 1987, "Government company"],
  ["U80902LH2017NPL009999", "Ladakh", 2017, "Not-for-profit"],
  ["U40101DN2022PLC005707", "Dadra and Nagar Haveli", 2022, "Public limited"],
  ["U70200TS2023PTC178384", "Telangana", 2023, "Private limited"],
  ["U70200OD2023PTC043378", "Odisha", 2023, "Private limited"],
  ["U68100UT2023PTC016011", "Uttarakhand", 2023, "Private limited"],
  ["U74999UR2015PTC001645", "Uttarakhand", 2015, "Private limited"],
  ["U23942CT2024PTC016061", "Chhattisgarh", 2024, "Private limited"],
  ["U66120MR2026PTC482234", "Maharashtra", 2026, "Private limited"],
  ["U71100UW2026PTC252908", "Uttar Pradesh", 2026, "Private limited"],
  ["U22203WR2026PTC294202", "West Bengal", 2026, "Private limited"],
  ["U91110MH2000GAP128069", "Maharashtra", 2000, "Public, limited by guarantee"],
  ["U99999MH1990GAT056560", "Maharashtra", 1990, "Private, limited by guarantee"],
];
for (const [cin, state, year, type] of REAL) {
  test(`real company ${cin}`, () => {
    const r = one(cin);
    assert.deepEqual(r.errors, []);
    assert.deepEqual([r.state, r.year, r.type], [state, year, type]);
  });
}

test("reads LLPINs with or without the hyphen", () => {
  for (const t of ["AAA-1234", "aaa1234", "AAA 1234", "AAA–1234", "ACC-0023"]) {
    const r = one(t);
    assert.equal(r.valid, true, t);
    assert.equal(r.kind, "llp");
    assert.match(r.id, /^[A-Z]{3}-\d{4}$/);
  }
  assert.equal(one("ZZZ-1234").notes.length, 1);
});

test("explains bad LLPINs", () => {
  assert.match(one("AAA-123").errors[0], /3 digits/);
  assert.match(one("AAA-12345").errors[0], /5 digits/);
  assert.match(one("AAA-l234").errors[0], /letter L where a digit/);
  assert.match(one("A1A-1234").errors[0], /must all be letters/);
  assert.match(one("AA-1234").errors[0], /2 letters/);
  assert.match(one("AAAA-1234").errors[0], /4 letters/);
  assert.equal(one("AAA-O123").suggestion, "AAA-0123");
  assert.equal(one("1234-AAA").valid, false);
});

test("forgives formatting", () => {
  for (const t of [
    "l17110mh1973plc019786", "  L17110MH1973PLC019786  ", "L17110 MH 1973 PLC 019786", "L-17110-MH-1973-PLC-019786",
    "1. L17110MH1973PLC019786", "CIN: L17110MH1973PLC019786", "CIN - L17110MH1973PLC019786", '"L17110MH1973PLC019786",',
    "L17110MH1973PLC019786\u200B", "Ｌ17110MH1973PLC019786", "• L17110MH1973PLC019786", "CIN No. L17110MH1973PLC019786",
    "(L17110MH1973PLC019786)",
  ]) {
    const r = one(t);
    assert.equal(r.valid, true, t);
    assert.equal(r.id, good, t);
  }
});

test("names the part that is wrong", () => {
  const cases = {
    X17110MH1973PLC019786: /Starts with “X”/,
    L1711OMH1973PLC019786: /letter O.*zero/,
    L17110XX1973PLC019786: /“XX” is not a state code/,
    L17110UK1973PLC019786: /Uttarakhand is UR or UT/,
    L17110MH2073PLC019786: /2073 is in the future/,
    L17110MH1773PLC019786: /1773 is too early/,
    L17110MH1973ABC019786: /“ABC” is not a company type/,
    L17110MH1973PVT019786: /PTC/,
    L17110MH1973PLC000000: /all zeros/,
    L17110MH1973PLC01978: /20 characters.*1 is missing/,
    L17110MH1973PLC0197866: /22 characters.*1 too many/,
    "L17110MH1973PLC01978!": /“!”/,
    "L17110МH1973PLC019786": /plain English letter/, // Cyrillic М
  };
  for (const [text, pattern] of Object.entries(cases)) {
    const r = one(text);
    assert.equal(r.valid, false, text);
    assert.match(r.errors.join(" "), pattern);
  }
});

test("reports every problem, not only the first", () => {
  assert.equal(one("X17110XX2073ABC019786").errors.length, 4);
});

test("says which part is short", () => {
  assert.match(one("L1711MH1973PLC019786").errors.join(" "), /industry code “1711” has 4 digits/i);
  assert.match(one("17110MH1973PLC019786").errors.join(" "), /L or U at the start is missing/);
});

test("suggests a fix only when there is one answer", () => {
  assert.equal(one("L1711OMH1973PLC019786").suggestion, good);
  assert.equal(one("117110MH1973PLC019786").suggestion, good);
  assert.equal(one("L17110MH1973PLC19786").suggestion, good);
  assert.equal(one("LL17110MH1973PLC019786").suggestion, good);
  assert.equal(one("L17110MH1973PLC0197862").suggestion, null);
  assert.equal(one("L171100D1973PLC019786").suggestion, null); // OD or DD
  assert.equal(one("L17110MH1973PLC01978").suggestion, null);
});

test("recognises other ID numbers", () => {
  assert.match(one("27AAACR5055K1ZK").errors[0], /GSTIN/);
  assert.match(one("AAACR5055K").errors[0], /PAN/);
  assert.match(one("F01234").errors[0], /FCRN/);
  assert.match(one("03287473").errors[0], /DIN/);
  assert.match(one("019786").errors[0], /registration number/);
  assert.match(one("Reliance Industries").errors[0], /not a name/);
});

test("reads spreadsheet rows and several numbers on a line", () => {
  const row = one("Reliance Industries\tL17110MH1973PLC019786\tMumbai");
  assert.equal(row.id, good);
  assert.equal(row.ignored, "Reliance Industries Mumbai");
  assert.equal(one("Reliance Industries L17110MH1973PLC019786").id, good);
  assert.equal(all(`${good}, AAA-1234; U72900KA2010PTC086596`).length, 3);
  assert.equal(all(`${good} U72900KA2010PTC086596`).length, 2);
  assert.equal(all(`${good}, AAA-123`)[1].valid, false);
});

test("handles empty input, blank lines and Windows line ends", () => {
  assert.deepEqual(all(""), []);
  assert.deepEqual(all(" \n\t\n"), []);
  const r = all(`${good}\r\n\r\nAAA-1234`);
  assert.deepEqual(r.map((x) => x.line), [1, 3]);
});

test("flags duplicates and odd combinations", () => {
  assert.equal(all(`${good}\n${good.toLowerCase()}`)[1].duplicateOf, 1);
  const r = one("L17110MH1973PTC019786");
  assert.equal(r.valid, true);
  assert.equal(r.notes.length, 1);
});

test("every known state and type code is accepted", () => {
  for (const s of Object.keys(STATES)) assert.equal(one(`U12345${s}2020PTC123456`).valid, true, s);
  for (const c of Object.keys(CLASSES)) assert.equal(one(`U12345DL2020${c}123456`).valid, true, c);
});

test("stays fast on big and hostile input", () => {
  const start = performance.now();
  assert.equal(all(Array(20000).fill(good).join("\n")).length, 20000);
  all("A".repeat(500000));
  all("1 ".repeat(200000));
  all("0".repeat(21) + "\n" + "00000000000000000000000");
  assert.ok(performance.now() - start < 3000);
});

test("does not hide a stray digit after a CIN", () => {
  const r = one(`${good} 9`);
  assert.equal(r.valid, false);
  assert.match(r.errors[0], /22 characters/);
  assert.equal(one(`1 ${good}`).valid, true); // a row number in front is fine
});

test("splits CINs that were run together", () => {
  assert.deepEqual(all(good + "U72900KA2010PTC086596").map((r) => r.id), [good, "U72900KA2010PTC086596"]);
});
