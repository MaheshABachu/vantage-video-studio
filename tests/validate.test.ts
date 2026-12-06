import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { paths } from "../pipeline/config";
import { numbersIn, validate } from "../pipeline/steps/01-validate";

/** A real, committed brief: the Meta video that was rendered and posted. */
const FIXTURE = "2026-12-05-meta-top-30-days";

describe("numbersIn (what the validator treats as a claim)", () => {
  it("finds digits, decimals, percents and thousands separators", () => {
    expect(numbersIn("55 questions, 70.8%, 1,399 in total").map((n) => n.value)).toEqual([55, 70.8, 1399]);
  });

  it("finds spelled-out numbers the voice will say", () => {
    expect(numbersIn("four questions are tied").map((n) => n.value)).toContain(4);
    expect(numbersIn("twenty one companies").map((n) => n.value)).toContain(21);
  });
});

describe("validate (script guardrails)", () => {
  const tmp: string[] = [];
  afterEach(() => {
    for (const dir of tmp.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
  });

  /** Copies the fixture brief, lets the test edit its script, and returns the new brief id. */
  function withScript(edit: (script: Record<string, unknown> & { sceneNarration: string[]; scenes: Record<string, unknown>[] }) => void): string {
    const id = `__test-${process.pid}-${tmp.length}`;
    const dir = path.join(paths.briefs, id);
    fs.cpSync(path.join(paths.briefs, FIXTURE), dir, { recursive: true, filter: (src) => !src.includes(`${path.sep}build`) });
    tmp.push(dir);
    const file = path.join(dir, "script.json");
    const script = JSON.parse(fs.readFileSync(file, "utf8"));
    edit(script);
    fs.writeFileSync(file, JSON.stringify(script, null, 2));
    return id;
  }

  it("passes the committed brief", () => {
    expect(validate(FIXTURE).errors).toEqual([]);
  });

  it("rejects a number that no recorded fact backs", () => {
    const id = withScript((s) => (s.sceneNarration[1] += " Meta reviewed 4242 candidates."));
    expect(validate(id).errors.join("\n")).toMatch(/"4242" isn't backed by any fact value/);
  });

  it("rejects frequency described as a probability", () => {
    const id = withScript((s) => (s.sceneNarration[1] = "Meta asks Two Sum 100% of the time."));
    expect(validate(id).errors.length).toBeGreaterThan(0);
  });

  it("rejects banned ad wording", () => {
    const id = withScript((s) => (s.sceneNarration[7] = "Only on Vantage. Find company-tagged questions on Vantage."));
    expect(validate(id).errors.join("\n")).toMatch(/Only on Vantage/i);
  });

  it("rejects naming the data source on screen", () => {
    const id = withScript((s) => (s.sceneNarration[0] += " Data from liquidslr."));
    expect(validate(id).errors.join("\n")).toMatch(/data sources/);
  });

  it("rejects a scene that cites a fact that doesn't exist", () => {
    const id = withScript((s) => (s.scenes[1] = { type: "questionCard", factIds: ["q99.title"] }));
    expect(validate(id).errors.join("\n")).toMatch(/unknown fact "q99.title"/);
  });
});
