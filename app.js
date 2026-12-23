import { checkList } from "./cin.js";

const $ = (id) => document.getElementById(id);
const input = $("input");
const table = document.querySelector("table");
const PAGE = 100; // rows drawn at a time, so a list of thousands stays quick

const EXAMPLES = `L17110MH1973PLC019786
U72900KA2010PTC086596
ACC-0023
L29191PN1960PLC020063
U05004LD1987GOI004937
L1711OMH1973PLC019786
U72900XX2010PTC08659`;

let results = [];
let filter = "all";
let shown = PAGE;

// Builds an element. Text always goes in as text, never as HTML, so nothing
// pasted into the box can run as code.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "onclick") node.onclick = value;
    else node.setAttribute(key, value);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

const cell = (className, label, from, ...children) =>
  el("td", { role: "cell", class: className, "data-label": label, "data-from": from }, ...children);

const count = (n) => n.toLocaleString("en-IN");
const matches = (r) => filter === "all" || (filter === "valid") === r.valid;

// ---------- Drawing results ----------

function drawNumber(r) {
  const id = el("span", { class: "id" });
  for (const s of r.segments) {
    const text = s.text.length > 60 ? s.text.slice(0, 60) + "…" : s.text;
    id.append(el("span", { class: s.ok ? "seg" : "seg bad", "data-part": s.key }, text));
  }
  if (r.kind === "llp" && r.valid) id.firstChild.after("-");
  const isLong = !r.valid && r.segments.some((s) => s.text.length > 24);
  return cell(isLong ? "id-cell long" : "id-cell", null, null, id, el("small", {}, `Line ${count(r.line)}`));
}

// Marks the characters that differ from what was typed.
function drawFix(r) {
  const typed = r.id.replace(/[\s-]/g, "");
  const plain = r.suggestion.replace("-", "");
  const code = el("code");
  let i = 0;
  for (const c of r.suggestion) {
    if (c === "-") { code.append(c); continue; }
    const changed = typed.length === plain.length && typed[i] !== c;
    code.append(changed ? el("mark", {}, c) : c);
    i++;
  }
  return el("div", { class: "fix" },
    "Did you mean", code,
    el("button", { type: "button", onclick: () => applyFix(r), "aria-label": `Use ${r.suggestion}` }, "Use this"));
}

function drawRow(r) {
  const verdict = cell("result", null, null,
    el("span", { class: `verdict ${r.valid ? "ok" : "bad"}` }, r.valid ? "Valid" : "Not valid"));
  const row = el("tr", { role: "row" }, drawNumber(r), verdict);

  if (!r.valid) {
    const why = cell("why", null, null, el("ul", {}, ...r.errors.map((e) => el("li", {}, e))), r.suggestion && drawFix(r));
    why.colSpan = 5;
    row.append(why);
  } else if (r.kind === "llp") {
    const none = cell("none", null, null, "An LLPIN doesn’t include listing, state or year.");
    none.colSpan = 3;
    row.append(cell("kind", "Kind", null, "LLP"), none,
      cell("type", "Type", null, "Limited liability partnership"));
  } else {
    row.append(
      cell("kind", "Kind", null, "Company"),
      cell("listing", "Listing", "listing", r.listed ? "Listed" : "Unlisted"),
      cell("state", "State", "state", r.state, r.registrar && el("small", {}, r.registrar)),
      cell("year", "Year", "year", String(r.year)),
      cell("type", "Type", "class", r.type, r.typeDetail && el("small", {}, r.typeDetail)));
  }

  const body = el("tbody", { role: "rowgroup" }, row);
  const notes = allNotes(r);
  if (notes.length) {
    const td = el("td", { role: "cell" }, ...notes.map((n) => el("p", {}, n)));
    td.colSpan = 7;
    body.append(el("tr", { role: "row", class: "note" }, td));
  }
  return body;
}

function allNotes(r) {
  const notes = [...r.notes];
  if (r.duplicateOf) {
    notes.push(r.duplicateOf === r.line ? "Appears twice on this line." : `Same number as line ${count(r.duplicateOf)}.`);
  }
  if (r.ignored) {
    const text = r.ignored.length > 80 ? r.ignored.slice(0, 80) + "…" : r.ignored;
    notes.push(`Skipped the other text on this line: ${text}`);
  }
  return notes;
}

function drawFilters() {
  const valid = results.filter((r) => r.valid).length;
  const options = [["all", "All", results.length], ["valid", "Valid", valid], ["invalid", "Not valid", results.length - valid]];
  $("filters").replaceChildren(...options.map(([key, label, n]) =>
    el("button", {
      type: "button",
      "aria-pressed": String(filter === key),
      onclick: () => {
        filter = key;
        shown = PAGE;
        draw();
        $("filters").querySelector('[aria-pressed="true"]').focus();
      },
    }, label, " ", el("b", {}, count(n)))));
  $("status").textContent = `${count(results.length)} checked. ${count(valid)} valid, ${count(results.length - valid)} not valid.`;
}

function draw() {
  const has = results.length > 0;
  $("guide").hidden = has;
  $("results").hidden = !has;
  $("clear").hidden = !input.value;
  $("example").hidden = !!input.value;
  if (!has) { $("status").textContent = ""; return; }

  drawFilters();
  const visible = results.filter(matches);
  table.querySelectorAll("tbody").forEach((b) => b.remove());
  table.append(...visible.slice(0, shown).map(drawRow));
  if (!visible.length) {
    const td = el("td", { role: "cell", class: "none" }, filter === "valid" ? "None of these numbers are valid." : "Every number is valid.");
    td.colSpan = 7;
    table.append(el("tbody", { role: "rowgroup" }, el("tr", { role: "row" }, td)));
  }
  const left = visible.length - shown;
  $("more").hidden = left <= 0;
  $("more").textContent = `Show ${count(Math.min(PAGE, left))} more of ${count(left)} left`;
}

// ---------- Actions ----------

function check({ jump = false } = {}) {
  results = checkList(input.value);
  shown = PAGE;
  if (filter !== "all" && !results.some(matches)) filter = "all";
  $("empty-hint").hidden = true;
  draw();
  // On a phone the results are below the box, so bring them into view.
  if (jump && results.length && matchMedia("(max-width: 1023px)").matches) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    input.blur();
    $("output").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }
}

function applyFix(r) {
  const lines = input.value.split(/\r\n|\r|\n/);
  // The replacement is a function so that "$" has no special meaning.
  lines[r.line - 1] = lines[r.line - 1].replace(r.raw, () => r.suggestion);
  input.value = lines.join("\n");
  const keep = shown;
  check();
  shown = keep;
  draw();
  $("output").focus({ preventScroll: true });
}

$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!input.value.trim()) {
    check();
    $("empty-hint").hidden = false;
    input.focus();
    return;
  }
  check({ jump: true });
});

// A paste is checked at once. While someone is typing their first number we
// wait for the button, because half a number would only show errors.
let pasted = false;
let timer;
input.addEventListener("paste", () => { pasted = true; });
input.addEventListener("input", () => {
  $("empty-hint").hidden = true;
  clearTimeout(timer);
  if (pasted) {
    pasted = false;
    check({ jump: true });
  } else if (results.length) {
    timer = setTimeout(check, 350);
  } else {
    draw();
  }
});
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("form").requestSubmit();
});

$("example").addEventListener("click", () => { input.value = EXAMPLES; check({ jump: true }); });
$("clear").addEventListener("click", () => { input.value = ""; filter = "all"; check(); input.focus(); });
$("more").addEventListener("click", () => { shown += PAGE; draw(); });

// ---------- Taking results away ----------

function exportRows() {
  const head = ["Line", "Number", "Result", "Kind", "Listing", "State", "Year", "Type", "Problem or note"];
  return [head, ...results.filter(matches).map((r) => [
    r.line,
    r.id,
    r.valid ? "Valid" : "Not valid",
    r.kind === "llp" ? "LLP" : r.kind === "company" ? "Company" : "",
    r.valid && r.kind === "company" ? (r.listed ? "Listed" : "Unlisted") : "",
    r.state ? r.state + (r.registrar ? ` (${r.registrar})` : "") : "",
    r.year || "",
    r.valid ? (r.kind === "llp" ? "Limited liability partnership" : r.type + (r.typeDetail ? ` (${r.typeDetail})` : "")) : "",
    [...r.errors, r.suggestion ? `Did you mean ${r.suggestion}?` : "", ...allNotes(r)].filter(Boolean).join(" "),
  ])];
}

// Spreadsheets run cells that start with = + - @ as formulas. A leading quote stops that.
const safe = (value) => {
  const text = String(value).replace(/[\t\r\n]+/g, " ");
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
};

function flash(button, text) {
  const original = button.dataset.label || (button.dataset.label = button.textContent);
  button.textContent = text;
  clearTimeout(button.timer);
  button.timer = setTimeout(() => { button.textContent = original; }, 1800);
}

$("copy").addEventListener("click", async (e) => {
  const button = e.currentTarget;
  try {
    await navigator.clipboard.writeText(exportRows().map((r) => r.map(safe).join("\t")).join("\n"));
    flash(button, "Copied");
  } catch {
    flash(button, "Copy blocked");
  }
});

$("download").addEventListener("click", () => {
  const csv = exportRows().map((r) => r.map((v) => `"${safe(v).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })); // BOM so Excel reads UTF-8
  el("a", { href: url, download: "cin-check.csv" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

draw();
