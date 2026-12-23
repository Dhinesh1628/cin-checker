import { expect, it } from "vitest";
import { readLive } from "../src/lib/liveReading";

const GOOD = "L17110MH1973PLC019786";
const read = (t: string) => readLive(t, 2026);
const statuses = (t: string) => {
  const r = read(t);
  return r.kind === "empty" ? [] : r.segments.map((s) => s.status);
};

it("never shows a verdict while a good CIN is being typed", () => {
  for (let i = 1; i < GOOD.length; i++) {
    const r = read(GOOD.slice(0, i));
    expect(r.kind, GOOD.slice(0, i)).toBe("typing");
    expect(statuses(GOOD.slice(0, i))).not.toContain("error");
  }
  expect(read(GOOD)).toMatchObject({ kind: "checked", result: { status: "valid" } });
});

it("never shows a verdict while a good LLPIN is being typed", () => {
  for (const full of ["AAB-4321", "AAB4321"]) {
    for (let i = 1; i < full.length; i++) expect(read(full.slice(0, i)).kind, full.slice(0, i)).toBe("typing");
    expect(read(full)).toMatchObject({ kind: "checked", result: { type: "LLPIN", status: "valid" } });
  }
});

it("decodes each part as soon as it is complete", () => {
  expect(statuses("L17110MH19")).toEqual(["ok", "ok", "ok", "pending", "pending", "pending"]);
  expect(statuses("L17110XX")).toEqual(["ok", "ok", "error", "pending", "pending", "pending"]);
});

it("gives a verdict once the text can no longer be right", () => {
  expect(read("L171X").kind).toBe("checked");
  expect(read("Reliance").kind).toBe("checked");
  expect(read(`${GOOD}1`)).toMatchObject({ kind: "checked", result: { status: "invalid" } });
  expect(read("   ").kind).toBe("empty");
});
