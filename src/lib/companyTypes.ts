export interface CompanyType {
  name: string;
  /** Private companies cannot offer shares to the public, so "listed" would be odd. */
  isPrivate?: boolean;
  note?: string;
}

/**
 * Three-letter codes found in characters 13 to 15 of a CIN.
 * A maintained reference, not a complete legal list. A code missing from here is
 * reported as "needs review", never as invalid.
 */
export const COMPANY_TYPES: Readonly<Record<string, CompanyType>> = {
  PLC: { name: "Public limited company" },
  PTC: { name: "Private limited company", isPrivate: true },
  OPC: { name: "One person company", isPrivate: true },
  NPL: { name: "Section 8 not-for-profit company" },
  GOI: { name: "Government of India company" },
  SGC: { name: "State government company" },
  FTC: { name: "Private subsidiary of a foreign company", isPrivate: true },
  FLC: {
    name: "Public subsidiary of a foreign company",
    note: "Published guides disagree on FLC. Most say public subsidiary of a foreign company. Some say financial lease company.",
  },
  GAP: { name: "Public company limited by guarantee" },
  GAT: { name: "Private company limited by guarantee", isPrivate: true },
  ULL: { name: "Public company with unlimited liability" },
  ULT: { name: "Private company with unlimited liability", isPrivate: true },
};

export const COMPANY_TYPE_HINTS: Readonly<Record<string, string>> = {
  PVT: "Private limited is PTC",
  LTD: "Public limited is PLC",
  PUB: "Public limited is PLC",
};

export const findCompanyType = (code: string): CompanyType | null =>
  Object.hasOwn(COMPANY_TYPES, code) ? COMPANY_TYPES[code]! : null;
