// Reads CINs and LLPINs. No page code in here, so it can be tested on its own.
//
//   L      17110     MH     1973  PLC    019786
//   listed industry  state  year  class  registration number

// Two-letter codes seen in CINs. Mostly states, but some registrar offices have
// their own code (Pune is PN), and some states changed code over the years.
export const STATES = {
  AN: ["Andaman and Nicobar Islands"],
  AP: ["Andhra Pradesh"],
  AR: ["Arunachal Pradesh"],
  AS: ["Assam"],
  BR: ["Bihar"],
  CH: ["Chandigarh"],
  CT: ["Chhattisgarh"],
  DC: ["Delhi", "Delhi II registrar"],
  DD: ["Daman and Diu"],
  DL: ["Delhi"],
  DN: ["Dadra and Nagar Haveli"],
  GA: ["Goa"],
  GJ: ["Gujarat"],
  HP: ["Himachal Pradesh"],
  HR: ["Haryana"],
  JH: ["Jharkhand"],
  JK: ["Jammu and Kashmir"],
  KA: ["Karnataka"],
  KL: ["Kerala"],
  LD: ["Lakshadweep"],
  LH: ["Ladakh"],
  ME: ["Maharashtra", "Nagpur registrar"],
  MH: ["Maharashtra"],
  ML: ["Meghalaya"],
  MN: ["Manipur"],
  MP: ["Madhya Pradesh"],
  MR: ["Maharashtra", "Mumbai II registrar"],
  MZ: ["Mizoram"],
  NL: ["Nagaland"],
  OD: ["Odisha"],
  OR: ["Odisha"],
  PB: ["Punjab"],
  PN: ["Maharashtra", "Pune registrar"],
  PY: ["Puducherry"],
  RJ: ["Rajasthan"],
  SK: ["Sikkim"],
  TG: ["Telangana"],
  TN: ["Tamil Nadu"],
  TR: ["Tripura"],
  TS: ["Telangana"],
  TZ: ["Tamil Nadu", "Coimbatore registrar"],
  UP: ["Uttar Pradesh"],
  UR: ["Uttarakhand"],
  UT: ["Uttarakhand"],
  UW: ["Uttar Pradesh", "Noida registrar"],
  WB: ["West Bengal"],
  WR: ["West Bengal", "Kolkata II registrar"],
};

// isPrivate marks the classes that cannot offer shares to the public.
export const CLASSES = {
  PLC: { name: "Public limited" },
  PTC: { name: "Private limited", isPrivate: true },
  OPC: { name: "One-person company", isPrivate: true },
  GOI: { name: "Government company", detail: "Central government" },
  SGC: { name: "Government company", detail: "State government" },
  NPL: { name: "Not-for-profit", detail: "Section 8 company" },
  FTC: { name: "Private limited", detail: "Subsidiary of a foreign company", isPrivate: true },
  FLC: {
    name: "Public limited",
    detail: "Subsidiary of a foreign company",
    note: "Guides disagree on FLC. Most say foreign subsidiary, some say financial lease company.",
  },
  GAP: { name: "Public, limited by guarantee", detail: "Often a club or association" },
  GAT: { name: "Private, limited by guarantee", detail: "Often a club or association", isPrivate: true },
  ULL: { name: "Public, unlimited liability" },
  ULT: { name: "Private, unlimited liability", isPrivate: true },
};

// Wrong codes that people reach for, and what to use instead.
const STATE_HINTS = {
  UK: "Uttarakhand is UR or UT.",
  CG: "Chhattisgarh is CT.",
  LA: "Ladakh is LH.",
  DH: "Dadra and Nagar Haveli is DN, Daman and Diu is DD.",
  PU: "Pune is PN, Punjab is PB.",
  MU: "Mumbai is MH.",
};
const CLASS_HINTS = {
  PVT: "Private limited is PTC.",
  PTE: "Private limited is PTC.",
  LTD: "Public limited is PLC.",
  PUB: "Public limited is PLC.",
  LLP: "LLPs have an LLPIN such as AAA-1234, not a CIN.",
};

const FIRST_YEAR = 1850; // India's first companies law
const PARTS = [
  { key: "listing", start: 0, end: 1 },
  { key: "industry", start: 1, end: 6 },
  { key: "state", start: 6, end: 8 },
  { key: "year", start: 8, end: 12 },
  { key: "class", start: 12, end: 15 },
  { key: "number", start: 15, end: 21 },
];

const CIN_SHAPE = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/;
const LLPIN_SHAPE = /^[A-Z]{3}\d{4}$/;

// ---------- Cleaning ----------

// NFKC turns full-width characters into plain ones. The rest removes invisible
// characters and makes every kind of dash a hyphen. Only a-z is upper-cased, so
// a look-alike foreign letter still shows up as an error.
function tidy(text) {
  return text
    .normalize("NFKC")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF\u00AD]/g, "")
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[a-z]/g, (c) => c.toUpperCase());
}

const compact = (text) => tidy(text).replace(/[\s-]/g, "");
const trimEdges = (text) => text.replace(/^[\s"'“”‘’([{.,;:]+|[\s"'“”‘’)\]}.,;:]+$/g, "");

// Drops a list marker ("1.", "•") and a label ("CIN:").
function stripLabel(line) {
  return trimEdges(
    trimEdges(line)
      .replace(/^(?:\d{1,5}[.)]\s*|[•*·–—-]\s+)/, "")
      .replace(/^(?:CIN|LLPIN)(?:\s*(?:NO|NUMBER))?\.?\s*[:=#\s-]\s*(?=\S)/i, "")
  );
}

const isShape = (text) => {
  const c = compact(text);
  return CIN_SHAPE.test(c) || LLPIN_SHAPE.test(c);
};

// Close enough to a CIN that it is clearly meant to be one.
const isNearCin = (text) => {
  const c = compact(text);
  return c.length >= 18 && c.length <= 24 && (c.match(/\d/g) || []).length >= 9;
};

// Finds the numbers on one line. Usually that is the whole line, but people also
// paste spreadsheet rows ("Reliance, L17110...") and several numbers at once.
function findNumbers(line) {
  const whole = stripLabel(line);
  if (isShape(whole)) return { found: [whole], ignored: "" };

  // Several CINs run together, as happens when line breaks are lost.
  const joined = compact(whole);
  if (joined.length > 21 && joined.length % 21 === 0 && !/\s/.test(whole)) {
    const chunks = joined.match(/.{21}/g);
    if (chunks.every((c) => CIN_SHAPE.test(c))) return { found: chunks, ignored: "" };
  }

  for (const separator of [/[,;|\t]+/, /\s+/]) {
    const pieces = whole.split(separator).map(stripLabel).filter(Boolean);
    if (pieces.length < 2) continue;
    const isCell = separator.source !== "\\s+";
    // "L17110MH1973PLC019786 9": the stray 9 may be part of the number, so do not hide it.
    if (!isCell && /^\d{1,3}$/.test(pieces.at(-1))) break;
    // Between commas, "AAA-123" is likely a mistyped LLPIN. Between spaces it may be anything.
    const wanted = (p) => isShape(p) || isNearCin(p) || (isCell && /^[A-Z]{2,4}-?\d{3,5}$/.test(compact(p)));
    const found = pieces.filter(wanted);
    if (found.length) {
      return { found, ignored: pieces.filter((p) => !wanted(p)).join(" ") };
    }
  }
  return { found: [whole || line.trim()], ignored: "" };
}

// ---------- Fixing look-alikes ----------

const TO_DIGIT = { O: "0", Q: "0", D: "0", I: "1", L: "1", Z: "2", S: "5", G: "6", B: "8" };
const TO_LETTER = { 0: "OD", 1: "IL", 2: "Z", 4: "A", 5: "S", 6: "G", 7: "T", 8: "B" };

const asDigits = (text) => text.replace(/[A-Z]/g, (c) => TO_DIGIT[c] || c);

// Every way to read digits in a letters-only part as letters.
function asLetters(text) {
  let options = [""];
  for (const c of text) {
    const choices = TO_LETTER[c] || c;
    options = options.flatMap((o) => [...choices].map((x) => o + x));
  }
  return options;
}

// Returns a corrected number only when exactly one correction works.
// Two possible answers would be a guess, so then it offers nothing.
function suggestCin(id, thisYear) {
  const answers = new Set();
  const attempt = (text) => {
    const p = Object.fromEntries(PARTS.map((x) => [x.key, text.slice(x.start, x.end)]));
    const first = /[1I|]/.test(p.listing) ? "L" : p.listing === "V" ? "U" : p.listing;
    for (const state of asLetters(p.state)) {
      for (const cls of asLetters(p.class)) {
        const fixed = first + asDigits(p.industry) + state + asDigits(p.year) + cls + asDigits(p.number);
        if (checkCin(fixed, thisYear).errors.length === 0) answers.add(fixed);
      }
    }
  };

  if (id.length === 21) attempt(id);
  if (id.length === 22) {
    for (let i = 0; i < 22; i++) {
      const shorter = id.slice(0, i) + id.slice(i + 1);
      if (checkCin(shorter, thisYear).errors.length === 0) answers.add(shorter);
    }
  }
  // A registration number of 19786 was probably 019786 with the zero lost.
  const short = id.match(/^([LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3})([1-9]\d{2,4})$/);
  if (short) attempt(short[1] + short[2].padStart(6, "0"));

  return answers.size === 1 ? [...answers][0] : null;
}

function suggestLlpin(id) {
  if (id.length !== 7) return null;
  const digits = asDigits(id.slice(3));
  const letters = asLetters(id.slice(0, 3));
  if (letters.length !== 1) return null;
  const fixed = letters[0] + digits;
  return LLPIN_SHAPE.test(fixed) && fixed !== id ? formatLlpin(fixed) : null;
}

const formatLlpin = (id) => `${id.slice(0, 3)}-${id.slice(3)}`;

// ---------- Checking ----------

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const strangeLetters = (id) => [...new Set([...id].filter((c) => !/[A-Z0-9]/.test(c)))];

function describeStrange(chars) {
  const foreign = chars.some((c) => c.codePointAt(0) > 127);
  const list = chars.slice(0, 3).map((c) => `“${c}”`).join(", ");
  return foreign
    ? `Contains ${list}, which is not a plain English letter or digit. Type it again by hand.`
    : `Contains ${list}. Only letters and digits are allowed.`;
}

function expectDigits(text, label) {
  if (/^\d+$/.test(text)) return null;
  const bad = [...text].find((c) => !/\d/.test(c));
  const swap = TO_DIGIT[bad];
  return swap
    ? `${label} “${text}” has the letter ${bad} where a digit should be. It may be ${swap === "0" ? "a zero" : `a ${swap}`}.`
    : `${label} “${text}” must be all digits.`;
}

function checkPart(key, text, thisYear) {
  switch (key) {
    case "listing":
      return text === "L" || text === "U"
        ? null
        : `Starts with “${text}”. A CIN starts with L (listed) or U (unlisted).`;
    case "industry":
      return expectDigits(text, "Industry code");
    case "state":
      if (STATES[text]) return null;
      return `“${text}” is not a state code used in CINs.${STATE_HINTS[text] ? " " + STATE_HINTS[text] : ""}`;
    case "year": {
      const notDigits = expectDigits(text, "Year");
      if (notDigits) return notDigits;
      if (+text > thisYear) return `Year ${text} is in the future.`;
      if (+text < FIRST_YEAR) return `Year ${text} is too early. India’s first companies law came in ${FIRST_YEAR}.`;
      return null;
    }
    case "class":
      if (CLASSES[text]) return null;
      return `“${text}” is not a company type code.${CLASS_HINTS[text] ? " " + CLASS_HINTS[text] : " Common ones are PLC, PTC and OPC."}`;
    case "number":
      if (text === "000000") return "Registration number is all zeros.";
      return expectDigits(text, "Registration number");
  }
}

function checkCin(id, thisYear) {
  const strange = strangeLetters(id);
  if (strange.length) return { segments: [{ text: id, ok: false }], errors: [describeStrange(strange)] };

  if (id.length === 21) {
    const segments = PARTS.map(({ key, start, end }) => {
      const text = id.slice(start, end);
      const error = checkPart(key, text, thisYear);
      return { key, text, ok: !error, error };
    });
    return { segments, errors: segments.filter((s) => s.error).map((s) => s.error) };
  }

  // Wrong length. If the parts can still be told apart, name the one that is off.
  const gap = id.length - 21;
  const count = `Has ${plural(id.length, "character")}. A CIN has 21, so ${
    gap < 0 ? `${-gap} ${gap === -1 ? "is" : "are"} missing` : `there ${gap === 1 ? "is" : "are"} ${gap} too many`
  }.`;
  const loose = id.match(/^([LU]?)(\d*)([A-Z]{1,3})(\d*)([A-Z]{2,4})(\d*)$/);
  if (!loose) return { segments: [{ text: id, ok: false }], errors: [count] };

  const names = {
    listing: "The L or U at the start",
    industry: "The industry code",
    state: "The state code",
    year: "The year",
    class: "The company type code",
    number: "The registration number",
  };
  const errors = [count];
  const segments = PARTS.map(({ key, start, end }, i) => {
    const text = loose[i + 1];
    const need = end - start;
    if (text.length !== need) {
      const unit = key === "state" || key === "class" ? "letter" : "digit";
      errors.push(
        text.length === 0
          ? `${names[key]} is missing.`
          : `${names[key]} “${text}” has ${plural(text.length, unit)}, it needs ${need}.`
      );
      return { key, text, ok: false };
    }
    const error = checkPart(key, text, thisYear);
    if (error) errors.push(error);
    return { key, text, ok: !error };
  }).filter((s) => s.text);
  return { segments, errors };
}

function checkLlpin(id) {
  const strange = strangeLetters(id);
  const errors = [];
  if (strange.length) {
    errors.push(describeStrange(strange));
  } else {
    const parts = id.match(/^([A-Z]*)(\d*)$/);
    if (id.length === 7 && !LLPIN_SHAPE.test(id)) {
      // Right length, so point at the character in the wrong place.
      const letters = id.slice(0, 3);
      if (/\d/.test(letters)) errors.push(`The first three characters “${letters}” must all be letters.`);
      const notDigits = expectDigits(id.slice(3), "Serial number");
      if (notDigits) errors.push(notDigits);
    } else if (parts) {
      const [, letters, digits] = parts;
      if (letters.length !== 3) errors.push(`Has ${plural(letters.length, "letter")} at the start. An LLPIN has 3.`);
      if (digits.length !== 4) errors.push(`Has ${plural(digits.length, "digit")} at the end. An LLPIN has 4.`);
    } else {
      errors.push("An LLPIN is 3 letters then 4 digits, like AAA-1234.");
    }
  }
  return errors;
}

// Other Indian ID numbers that get pasted by mistake.
function otherId(id) {
  if (/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(id)) return "This looks like a GSTIN (tax registration), not a CIN or LLPIN.";
  if (/^[A-Z]{5}\d{4}[A-Z]$/.test(id)) return "This looks like a PAN (tax number), not a CIN or LLPIN.";
  if (/^F\d{5}$/.test(id)) return "This looks like an FCRN, the number for a foreign company’s Indian office. It is not a CIN or LLPIN.";
  if (/^\d{8}$/.test(id)) return "This looks like a DIN (director number), not a CIN or LLPIN.";
  if (/^\d{1,6}$/.test(id)) return "This looks like only a registration number. Paste the full 21-character CIN.";
  return null;
}

function checkOne(raw, thisYear) {
  const id = compact(raw);
  const base = { raw, id: raw.trim(), kind: null, valid: false, segments: [], errors: [], notes: [], suggestion: null };

  const other = otherId(id);
  if (other) return { ...base, segments: [{ text: base.id, ok: false }], errors: [other] };

  if (!/\d/.test(id)) {
    return {
      ...base,
      segments: [{ text: base.id, ok: false }],
      errors: ["No number found here. Paste a CIN or LLPIN, not a name."],
    };
  }

  // Short and starting with a letter: treat it as an LLPIN.
  if (id.length >= 5 && id.length <= 10 && !/^[LU]\d{4}/.test(id) && /^[A-Z\d]{1,4}/.test(id) && /[A-Z]/.test(id.slice(0, 3))) {
    const errors = checkLlpin(id);
    if (errors.length) {
      return { ...base, kind: "llp", segments: [{ text: base.id, ok: false }], errors, suggestion: suggestLlpin(id) };
    }
    const notes = [];
    if (id[0] !== "A") {
      notes.push("The format is right, but the LLPINs we have seen all start with A. Confirm this one on the MCA site.");
    }
    if (id === "AAA0000") notes.push("LLPINs are said to start at AAA-0001. Confirm this one on the MCA site.");
    return {
      ...base,
      id: formatLlpin(id),
      kind: "llp",
      valid: true,
      segments: [{ key: "series", text: id.slice(0, 3), ok: true }, { key: "serial", text: id.slice(3), ok: true }],
      notes,
    };
  }

  if (id.length < 12 || id.length > 30) {
    return {
      ...base,
      segments: [{ text: base.id, ok: false }],
      errors: [`Not a CIN or LLPIN. A CIN has 21 characters and an LLPIN has 7. This has ${id.length.toLocaleString("en-IN")}.`],
    };
  }

  const { segments, errors } = checkCin(id, thisYear);
  if (errors.length) {
    return { ...base, id, kind: "company", segments, errors, suggestion: suggestCin(id, thisYear) };
  }

  const part = Object.fromEntries(segments.map((s) => [s.key, s.text]));
  const cls = CLASSES[part.class];
  const [state, registrar] = STATES[part.state];
  const notes = [];
  if (part.listing === "L" && cls.isPrivate) {
    notes.push("Marked as listed, but this type of company cannot list its shares. Confirm it on the MCA site.");
  }
  if (cls.note) notes.push(cls.note);
  return {
    ...base,
    id,
    kind: "company",
    valid: true,
    segments,
    notes,
    listed: part.listing === "L",
    state,
    registrar: registrar || null,
    year: +part.year,
    type: cls.name,
    typeDetail: cls.detail || null,
    industry: part.industry,
    number: part.number,
  };
}

// Reads a pasted list. Returns one result per number found, in order.
export function checkList(text, thisYear = new Date().getFullYear()) {
  const results = [];
  const firstSeen = new Map();
  text.split(/\r\n|\r|\n/).forEach((line, index) => {
    if (!compact(line)) return;
    const { found, ignored } = findNumbers(line);
    for (const raw of found) {
      const result = { ...checkOne(raw, thisYear), line: index + 1, ignored };
      if (result.valid) {
        if (firstSeen.has(result.id)) result.duplicateOf = firstSeen.get(result.id);
        else firstSeen.set(result.id, result.line);
      }
      results.push(result);
    }
  });
  return results;
}
