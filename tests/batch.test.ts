import { describe, expect, it, test } from "vitest";
import { COLUMNS, defuse, toCsv, toRow } from "../src/lib/csvExporter";
import { BatchLimitError, checkBatch, checkIdentifier, countIdentifiers, MAX_BATCH } from "../src/lib/identifierParser";

const YEAR = 2026;
const GOOD = "L17110MH1973PLC019786";
const batch = (text: string) => checkBatch(text, YEAR);

describe("batches", () => {
  it("returns nothing for empty input", async () => {
    expect(await batch("")).toEqual([]);
    expect(await batch(" \n\t\r\n  ")).toEqual([]);
  });

  it("skips blank lines but keeps real line numbers, for every kind of line break", async () => {
    for (const br of ["\n", "\r\n", "\r"]) {
      expect((await batch([GOOD, "", "  ", "AAB-4321"].join(br))).map((r) => r.line)).toEqual([1, 4]);
    }
  });

  it("checks a mixed batch independently", async () => {
    const r = await batch(`${GOOD}\nAAB-4321\nX17110MH1973PLC019786\nhello\nL17110MH1973ABC019786`);
    expect(r.map((x) => [x.type, x.status])).toEqual([
      ["CIN", "valid"], ["LLPIN", "valid"], ["CIN", "invalid"], ["UNKNOWN", "invalid"], ["CIN", "review"],
    ]);
  });

  it("keeps duplicates and points at the first one", async () => {
    const r = await batch(`${GOOD}\n${GOOD.toLowerCase()}\nAAB-4321\nAAB4321`);
    expect(r.map((x) => x.duplicateOf)).toEqual([null, 1, null, 3]);
  });

  it("accepts the limit and refuses one more", async () => {
    const lines = Array.from({ length: MAX_BATCH }, (_, i) => `U72900KA2010PTC${String(i + 1).padStart(6, "0")}`);
    const r = await batch(lines.join("\n\n"));
    expect(r).toHaveLength(MAX_BATCH);
    expect(r.every((x) => x.status === "valid")).toBe(true);
    await expect(batch([...lines, GOOD].join("\n"))).rejects.toBeInstanceOf(BatchLimitError);
  });

  it("stays fast on hostile input", async () => {
    const start = performance.now();
    await batch(["A".repeat(200_000), "1 ".repeat(100_000), "0".repeat(21), "LLLLLLLLLLLLLLLLLLLLL", "8".repeat(20) + "A"].join("\n"));
    await batch(Array(MAX_BATCH).fill("0000000000000000000A0").join("\n"));
    expect(performance.now() - start).toBeLessThan(3000);
  });

  it("counts identifiers, not lines", () => expect(countIdentifiers(`\n${GOOD}\n\nx\n`)).toBe(2));
});

describe("unknown formats", () => {
  test.each([
    ["Reliance Industries", /accepts CINs/], ["27AAACR5055K1ZK", /GSTIN/], ["AAACR5055K", /PAN/], ["F01234", /FCRN/],
    ["03287473", /DIN/], ["019786", /registration number/], ["😀", /accepts CINs/], ["constructor", /accepts CINs/],
    ["<img src=x onerror=alert(1)>", /accepts CINs/], ["=1+1", /accepts CINs/],
  ])("%s", (text, note) => {
    const r = checkIdentifier(text, YEAR);
    expect(r).toMatchObject({ type: "UNKNOWN", status: "invalid" });
    expect(r.issues[0]?.message).toBe("Unrecognised identifier format.");
    expect(r.notes[0]).toMatch(note);
  });

  it("offers the identifiers found inside a longer line", () => {
    expect(checkIdentifier(`Reliance Industries, ${GOOD}`, YEAR).suggestions).toEqual([GOOD]);
    expect(checkIdentifier(`${GOOD}, AAB-4321`, YEAR).suggestions).toEqual([GOOD, "AAB-4321"]);
    expect(checkIdentifier(GOOD + GOOD, YEAR).suggestions).toEqual([GOOD, GOOD]);
  });
});

describe("CSV export", () => {
  it("has the agreed columns and values", async () => {
    const [cin, llp, bad] = await batch(`${GOOD}\nAAB-4321\nL17110XX1973PLC019786`);
    expect(COLUMNS).toHaveLength(10);
    expect(toRow(cin!)).toEqual([GOOD, "CIN", "Valid", "Listed", "17110", "Maharashtra", "1973", "Public limited company", "019786", ""]);
    expect(toRow(llp!).slice(3, 6)).toEqual(["Not applicable", "Not encoded in LLPIN", "Not encoded in LLPIN"]);
    expect(toRow(bad!).at(-1)).toBe("Unknown state code: XX.");
  });

  it("stops spreadsheet formulas", async () => {
    for (const t of ["=1+1", "+1", "-1", "@SUM(A1)", "  =1", "\t=1", "＝1"]) expect(defuse(t)[0]).toBe("'");
    expect(defuse(GOOD)).toBe(GOOD);
    expect(toCsv(await batch('=HYPERLINK("http://x","y")'))).toContain('"\'=HYPERLINK(""HTTP://X"",""Y"")"');
  });
});
