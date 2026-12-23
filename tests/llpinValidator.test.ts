import { expect, it, test } from "vitest";
import { checkIdentifier } from "../src/lib/identifierParser";

const check = (text: string) => checkIdentifier(text, 2026);

test.each(["AAB-4321", "AAB4321", "aab-4321", "  AAB-4321 ", "ACC-0023"])("accepts %s", (text) => {
  const r = check(text);
  expect(r).toMatchObject({ type: "LLPIN", status: "valid", cin: null, issues: [], notes: [] });
});

test.each([
  ["AAB-432", "Incorrect length. Expected 7 characters, received 6."],
  ["AAB-43210", "Incorrect length. Expected 7 characters, received 8."],
  ["AA-4321", "Incorrect length. Expected 7 characters, received 6."],
  ["AAAB-4321", "Incorrect length. Expected 7 characters, received 8."],
  ["A1B-4321", "The first three characters must be letters."],
  ["AAB-43X1", "The last four characters must be digits."],
  ["AAB-l234", "The last four characters must be digits. The letter L may be the digit 1."],
  ["AAB 4321", "Contains a space."],
  ["AAB--4321", "Contains a dash."],
  ["AA-B4321", "Contains a dash."],
  ["AAB–4321", "Contains a dash."],
  ["AAB-4321-", "Contains a dash."],
])("rejects %s", (text, message) => {
  const r = check(text);
  expect(r.type).toBe("LLPIN");
  expect(r.status).toBe("invalid");
  expect(r.issues[0]?.message).toBe(message);
});

it("suggests a clean version", () => {
  expect(check("AAB 4321").suggestions).toEqual(["AAB-4321"]);
  expect(check("AAB-O123").suggestions).toEqual(["AAB-0123"]);
  expect(check("AAB-432").suggestions).toEqual([]);
});

it("adds a note for a series that has not been seen", () => {
  expect(check("ZZZ-9999")).toMatchObject({ status: "valid" });
  expect(check("ZZZ-9999").notes).toHaveLength(1);
});
