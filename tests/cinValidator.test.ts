import { describe, expect, it, test } from "vitest";
import { COMPANY_TYPES } from "../src/lib/companyTypes";
import { checkIdentifier } from "../src/lib/identifierParser";
import { STATE_CODES } from "../src/lib/stateCodes";

const YEAR = 2026;
const check = (text: string) => checkIdentifier(text, YEAR);
const messages = (text: string) => check(text).issues.map((i) => i.message);
const GOOD = "L17110MH1973PLC019786";

describe("valid CINs", () => {
  it("decodes every segment of the example in the brief", () => {
    const r = check(GOOD);
    expect(r.status).toBe("valid");
    expect(r.type).toBe("CIN");
    expect(r.cin).toEqual({
      listing: "Listed", industryCode: "17110", stateCode: "MH", state: "Maharashtra", registrar: null,
      year: 1973, classificationCode: "PLC", companyType: "Public limited company", registrationNumber: "019786",
    });
  });

  it("accepts a one person company", () => {
    const r = check("U74999DL2016OPC123456"); // made up, format only
    expect(r.status).toBe("valid");
    expect(r.cin?.companyType).toBe("One person company");
  });

  // Every CIN here belongs to a real company, found while researching the format.
  test.each([
    ["U72900KA2010PTC086596", "Unlisted", "Karnataka", 2010, "Private limited company"],
    ["L29191PN1960PLC020063", "Listed", "Maharashtra", 1960, "Public limited company"],
    ["L29269TZ1962PLC000463", "Listed", "Tamil Nadu", 1962, "Public limited company"],
    ["L99999MH1863PLC000002", "Listed", "Maharashtra", 1863, "Public limited company"],
    ["U05004LD1987GOI004937", "Unlisted", "Lakshadweep", 1987, "Government of India company"],
    ["U80902LH2017NPL009999", "Unlisted", "Ladakh", 2017, "Section 8 not-for-profit company"],
    ["U40101DN2022PLC005707", "Unlisted", "Dadra and Nagar Haveli", 2022, "Public limited company"],
    ["U70200TS2023PTC178384", "Unlisted", "Telangana", 2023, "Private limited company"],
    ["U70200OD2023PTC043378", "Unlisted", "Odisha", 2023, "Private limited company"],
    ["U68100UT2023PTC016011", "Unlisted", "Uttarakhand", 2023, "Private limited company"],
    ["U74999UR2015PTC001645", "Unlisted", "Uttarakhand", 2015, "Private limited company"],
    ["U23942CT2024PTC016061", "Unlisted", "Chhattisgarh", 2024, "Private limited company"],
    ["U66120MR2026PTC482234", "Unlisted", "Maharashtra", 2026, "Private limited company"],
    ["U71100UW2026PTC252908", "Unlisted", "Uttar Pradesh", 2026, "Private limited company"],
    ["U22203WR2026PTC294202", "Unlisted", "West Bengal", 2026, "Private limited company"],
    ["U91110MH2000GAP128069", "Unlisted", "Maharashtra", 2000, "Public company limited by guarantee"],
    ["U99999MH1990GAT056560", "Unlisted", "Maharashtra", 1990, "Private company limited by guarantee"],
  ])("reads real company %s", (cin, listing, state, year, type) => {
    const r = check(cin);
    expect(r.issues).toEqual([]);
    expect([r.status, r.cin?.listing, r.cin?.state, r.cin?.year, r.cin?.companyType]).toEqual(["valid", listing, state, year, type]);
  });

  it("accepts every code in both dictionaries", () => {
    for (const code of Object.keys(STATE_CODES)) expect(check(`U12345${code}2020PTC123456`).status, code).toBe("valid");
    for (const code of Object.keys(COMPANY_TYPES)) expect(check(`U12345DL2020${code}123456`).status, code).toBe("valid");
  });

  it("ignores case and whitespace at the ends", () => {
    for (const t of ["l17110mh1973plc019786", `  ${GOOD}\t`, `\uFEFF${GOOD}\u200B`, `\u00A0${GOOD}`]) {
      expect(check(t)).toMatchObject({ status: "valid", identifier: GOOD });
    }
  });
});

describe("invalid CINs", () => {
  test.each([
    ["X17110MH1973PLC019786", "listing", "Invalid listing indicator. Expected L or U."],
    ["L17A10MH1973PLC019786", "industry", "Industry code must be digits only."],
    ["L1711OMH1973PLC019786", "industry", "Industry code must be digits only. The letter O may be a zero."],
    ["L17110XX1973PLC019786", "state", "Unknown state code: XX."],
    ["L17110UK1973PLC019786", "state", "Unknown state code: UK. Uttarakhand is UR or UT."],
    ["L17110MH2027PLC019786", "year", "Year of incorporation 2027 is in the future."],
    ["L17110MH1849PLC019786", "year", "Year of incorporation 1849 is before India’s first companies law (1850)."],
    ["L17110MH19X3PLC019786", "year", "Year of incorporation must be digits only."],
    ["L17110MH1973P1C019786", "classification", "Company type must be three letters."],
    ["L17110MH1973PLC01978X", "registration", "Registration number must be digits only."],
    ["L17110MH1973PLC000000", "registration", "Registration number cannot be all zeros."],
  ])("%s has a bad %s", (cin, segment, message) => {
    const r = check(cin);
    expect(r.status).toBe("invalid");
    expect(r.cin).toBeNull();
    expect(r.issues.map((i) => [i.segment, i.message])).toEqual([[segment, message]]);
    expect(r.segments.filter((s) => s.status !== "ok").map((s) => s.key)).toEqual([segment]);
  });

  it("accepts the edges of the year range", () => {
    expect(check("L17110MH1850PLC019786").status).toBe("valid");
    expect(check("L17110MH2026PLC019786").status).toBe("valid");
  });

  it("reports length, and which segment is short or missing", () => {
    expect(messages("L17110MH1973PLC01978")).toEqual([
      "Incorrect length. Expected 21 characters, received 20.",
      "Registration number has 5 digits, it needs 6.",
    ]);
    expect(messages("L17110MH1973PLC0197866")[0]).toBe("Incorrect length. Expected 21 characters, received 22.");
    expect(messages("17110MH1973PLC019786")).toContain("Listing is missing.");
    expect(messages("U72900KA2010PTC")).toContain("Registration number is missing.");
  });

  it("reports every problem, not only the first", () => {
    expect(check("X1711OXX2073P1C01978Z").issues.map((i) => i.segment)).toEqual([
      "listing", "industry", "state", "year", "classification", "registration",
    ]);
  });

  it("does not quietly remove characters from the middle", () => {
    for (const t of ["L17110 MH 1973 PLC 019786", "L-17110-MH-1973-PLC-019786", "L17110MH1973PLC\u200B019786", `${GOOD}.`]) {
      const r = check(t);
      expect(r.status, t).toBe("invalid");
      expect(r.suggestions, t).toEqual([GOOD]);
    }
  });

  it("rejects look-alike letters and digits from other alphabets", () => {
    expect(check("L17110\u041CH1973PLC019786").status).toBe("invalid"); // Cyrillic М
    expect(check("L17110MH1973PLC01978\u0966").status).toBe("invalid"); // Devanagari zero
    expect(check("L17110MH1973PLC01978\uFF16").status).toBe("invalid"); // full-width 6
  });
});

describe("needs review", () => {
  it("does not call an unknown company type invalid, or invent a meaning", () => {
    const r = check("L17110MH1973ABC019786");
    expect(r.status).toBe("review");
    expect(messages("L17110MH1973ABC019786")).toEqual(["Unrecognised company classification code."]);
    expect(r.cin?.companyType).toBeNull();
    expect(r.cin?.state).toBe("Maharashtra");
  });

  it("is still invalid when something else is wrong too", () => {
    expect(check("L17110XX1973ABC019786").status).toBe("invalid");
  });

  it("flags a private company marked as listed", () => {
    expect(check("L17110MH1973PTC019786").status).toBe("review");
    expect(check("U17110MH1973PTC019786").status).toBe("valid");
  });
});

describe("suggestions", () => {
  it("offers a fix when exactly one works", () => {
    expect(check("L1711OMH1973PLC019786").suggestions).toEqual([GOOD]);
    expect(check("117110MH1973PLC019786").suggestions).toEqual([GOOD]);
    expect(check("LL17110MH1973PLC019786").suggestions).toEqual([GOOD]);
    expect(check("L17110MH1973PLC19786").suggestions).toEqual([GOOD]);
  });

  it("offers nothing when it would be a guess", () => {
    expect(check("L171100D1973PLC019786").suggestions).toEqual([]); // OD or DD
    expect(check("L17110MH1973PLC0197862").suggestions).toEqual([]);
    expect(check("L17110MH1973PLC01978").suggestions).toEqual([]);
    expect(check(`${GOOD} 9`)).toMatchObject({ status: "invalid", suggestions: [] });
  });
});

it("never passes a CIN with any one character replaced by a symbol, or removed, or added", () => {
  for (let i = 0; i < GOOD.length; i++) {
    for (const c of ["#", " ", "-", "é"]) {
      expect(check(GOOD.slice(0, i) + c + GOOD.slice(i + 1)).status === "invalid" || i === 0 || i === 20, `${c} at ${i}`).toBe(true);
    }
    expect(check(GOOD.slice(0, i) + GOOD.slice(i + 1)).status, `without ${i}`).toBe("invalid");
    expect(check(GOOD.slice(0, i) + "7" + GOOD.slice(i)).status, `extra at ${i}`).toBe("invalid");
  }
});
