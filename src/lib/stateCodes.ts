export interface StateCode {
  state: string;
  /** Set when the code belongs to one registrar office rather than the whole state. */
  registrar?: string;
}

/**
 * Two-letter codes found in characters 7 and 8 of a CIN.
 *
 * MCA does not appear to publish one official list. These come from published
 * guides, and the less common codes were checked against real companies' CINs
 * (see tests/cinValidator.test.ts). Limits worth knowing:
 *
 * - Some codes name a registrar office, not a state: PN is Pune, TZ is Coimbatore.
 * - Five offices opened in February 2026 with their own codes: DC, ME, MR, UW, WR.
 *   DC and ME come from one guide only. We found no company using them yet.
 * - Telangana, Odisha and Uttarakhand each have an older and a newer code.
 * - A code is the jurisdiction when the CIN was issued. Boundaries have moved since,
 *   so an old AP or JK number may belong to a company now in Telangana or Ladakh.
 */
export const STATE_CODES: Readonly<Record<string, StateCode>> = {
  AN: { state: "Andaman and Nicobar Islands" },
  AP: { state: "Andhra Pradesh" },
  AR: { state: "Arunachal Pradesh" },
  AS: { state: "Assam" },
  BR: { state: "Bihar" },
  CH: { state: "Chandigarh" },
  CT: { state: "Chhattisgarh" },
  DC: { state: "Delhi", registrar: "Delhi II" },
  DD: { state: "Daman and Diu" },
  DL: { state: "Delhi" },
  DN: { state: "Dadra and Nagar Haveli" },
  GA: { state: "Goa" },
  GJ: { state: "Gujarat" },
  HP: { state: "Himachal Pradesh" },
  HR: { state: "Haryana" },
  JH: { state: "Jharkhand" },
  JK: { state: "Jammu and Kashmir" },
  KA: { state: "Karnataka" },
  KL: { state: "Kerala" },
  LD: { state: "Lakshadweep" },
  LH: { state: "Ladakh" },
  ME: { state: "Maharashtra", registrar: "Nagpur" },
  MH: { state: "Maharashtra" },
  ML: { state: "Meghalaya" },
  MN: { state: "Manipur" },
  MP: { state: "Madhya Pradesh" },
  MR: { state: "Maharashtra", registrar: "Mumbai II" },
  MZ: { state: "Mizoram" },
  NL: { state: "Nagaland" },
  OD: { state: "Odisha" },
  OR: { state: "Odisha" },
  PB: { state: "Punjab" },
  PN: { state: "Maharashtra", registrar: "Pune" },
  PY: { state: "Puducherry" },
  RJ: { state: "Rajasthan" },
  SK: { state: "Sikkim" },
  TG: { state: "Telangana" },
  TN: { state: "Tamil Nadu" },
  TR: { state: "Tripura" },
  TS: { state: "Telangana" },
  TZ: { state: "Tamil Nadu", registrar: "Coimbatore" },
  UP: { state: "Uttar Pradesh" },
  UR: { state: "Uttarakhand" },
  UT: { state: "Uttarakhand" },
  UW: { state: "Uttar Pradesh", registrar: "Noida" },
  WB: { state: "West Bengal" },
  WR: { state: "West Bengal", registrar: "Kolkata II" },
};

/** Codes people often reach for, and what a CIN uses instead. */
export const STATE_HINTS: Readonly<Record<string, string>> = {
  UK: "Uttarakhand is UR or UT",
  CG: "Chhattisgarh is CT",
  LA: "Ladakh is LH",
  DH: "Dadra and Nagar Haveli is DN, Daman and Diu is DD",
  PU: "Pune is PN, Punjab is PB",
  MU: "Mumbai is MH",
};

/** Own-property lookup, so a code such as "constructor" can never match. */
export const findState = (code: string): StateCode | null =>
  Object.hasOwn(STATE_CODES, code) ? STATE_CODES[code]! : null;
