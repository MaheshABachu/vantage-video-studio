import { describe, expect, it } from "vitest";
import { NAMED_QUERIES, QueryRejected, validateSelect } from "../pipeline/db";

/** The SQL allowlist is the first line of defense; the read-only DB role is the second. */
describe("validateSelect (read-only SQL guard)", () => {
  it("accepts a normal analytics query over allowed tables", () => {
    expect(() =>
      validateSelect(`
        WITH top AS (
          SELECT q.title, round(cq.frequency_score::numeric, 1) AS freq
          FROM lc_company_questions cq JOIN lc_questions q ON q.id = cq.question_id
          WHERE cq.time_window = '30days'
        )
        SELECT title, freq, row_number() OVER (ORDER BY freq DESC) AS rank FROM top LIMIT 10`),
    ).not.toThrow();
  });

  it("accepts every named query the pipeline ships with", () => {
    for (const [name, q] of Object.entries(NAMED_QUERIES)) {
      const sql = q.sql.replace(/\{\{postings\}\}/g, "internship_postings");
      expect(() => validateSelect(sql), name).not.toThrow();
    }
  });

  const rejected: [string, string][] = [
    ["writes", "INSERT INTO lc_topics (name) VALUES ('x')"],
    ["stacked statements", "SELECT 1; DROP TABLE lc_topics"],
    ["personal tables", "SELECT * FROM profiles"],
    ["personal tables hidden in a subquery", "SELECT (SELECT count(*) FROM subscriptions) AS n FROM lc_topics"],
    ["non-public schemas", "SELECT * FROM auth.users"],
    ["tables outside the allowlist", "SELECT * FROM some_new_table"],
    ["RPCs / non-allowlisted functions", "SELECT landing_stats()"],
    ["pg_sleep", "SELECT pg_sleep(10)"],
    ["session changes", "SET role postgres"],
  ];
  it.each(rejected)("rejects %s", (_label, sql) => {
    expect(() => validateSelect(sql)).toThrow(QueryRejected);
  });

  it("ignores forbidden words inside string literals and comments", () => {
    expect(() => validateSelect("SELECT name FROM lc_topics WHERE name = 'delete me' -- drop table")).not.toThrow();
  });
});
