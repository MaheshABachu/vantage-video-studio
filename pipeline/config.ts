import path from "node:path";
import fs from "node:fs";
import { config as loadDotenv } from "dotenv";
import { z } from "zod";

// Repo root = parent of /pipeline, regardless of where the command is run from.
export const ROOT = path.resolve(__dirname, "..");

loadDotenv({ path: path.join(ROOT, ".env"), quiet: true });

const optionalString = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v))
  .optional();

const EnvSchema = z.object({
  VANTAGE_URL: z.string().url().default("https://www.vantageprep.dev"),
  VANTAGE_REPO_PATH: optionalString,
  TEST_ACCOUNT_EMAIL: optionalString,
  TEST_ACCOUNT_PASSWORD: optionalString,
  SUPABASE_READONLY_DB_URL: optionalString,
  TTS_VOICE: z.string().default("af_heart"),
  TTS_SPEED: z.coerce.number().min(0.5).max(2).default(1),
  // Comma-separated HH:MM posting slots, interpreted in SLOT_TIMEZONE.
  SLOT_TIMES: z
    .string()
    .default("09:00,12:30,19:00")
    .transform((v) => v.split(",").map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(z.string().regex(/^\d{2}:\d{2}$/, "SLOT_TIMES entries must be HH:MM"))),
  SLOT_TIMEZONE: z.string().default("America/Chicago"),
});

export type Env = z.infer<typeof EnvSchema>;

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid .env:\n" + z.prettifyError(parsed.error));
  process.exit(1);
}
export const env: Env = parsed.data;

export const paths = {
  root: ROOT,
  briefs: path.join(ROOT, "briefs"),
  ideas: path.join(ROOT, "ideas"),
  backlog: path.join(ROOT, "ideas", "backlog.json"),
  content: path.join(ROOT, "content"),
  siteMd: path.join(ROOT, "content", "site.md"),
  brandJson: path.join(ROOT, "content", "brand.json"),
  siteMap: path.join(ROOT, "content", "site-map.json"),
  dataModel: path.join(ROOT, "content", "data-model.md"),
  topicsUsed: path.join(ROOT, "content", "topics-used.json"),
  // Playwright storageState for the test account (gitignored).
  authState: path.join(ROOT, ".auth", "vantage.json"),
  brief: (briefId: string) => {
    const dir = path.join(ROOT, "briefs", briefId);
    return {
      dir,
      briefMd: path.join(dir, "brief.md"),
      plan: path.join(dir, "plan.json"),
      data: path.join(dir, "data.json"),
      captures: path.join(dir, "captures"),
      script: path.join(dir, "script.json"),
      status: path.join(dir, "status.json"),
      uploadKit: path.join(dir, "UPLOAD_KIT.md"),
      build: path.join(dir, "build"),
    };
  },
};

/** Throws a readable error if any of the given env vars are missing. */
export function requireEnv<K extends keyof Env>(...keys: K[]): { [P in K]-?: NonNullable<Env[P]> } {
  const missing = keys.filter((k) => env[k] === undefined || env[k] === "");
  if (missing.length) {
    throw new Error(`Missing required .env value(s): ${missing.join(", ")} — see .env.example`);
  }
  return Object.fromEntries(keys.map((k) => [k, env[k]])) as { [P in K]-?: NonNullable<Env[P]> };
}

function summary() {
  const secret = (v: unknown) => (v ? "set" : "MISSING");
  return {
    root: ROOT,
    VANTAGE_URL: env.VANTAGE_URL,
    VANTAGE_REPO_PATH: env.VANTAGE_REPO_PATH
      ? `${env.VANTAGE_REPO_PATH}${fs.existsSync(env.VANTAGE_REPO_PATH) ? "" : "  (path not found!)"}`
      : "MISSING",
    TEST_ACCOUNT_EMAIL: secret(env.TEST_ACCOUNT_EMAIL),
    TEST_ACCOUNT_PASSWORD: secret(env.TEST_ACCOUNT_PASSWORD),
    SUPABASE_READONLY_DB_URL: secret(env.SUPABASE_READONLY_DB_URL),
    TTS_VOICE: env.TTS_VOICE,
    TTS_SPEED: env.TTS_SPEED,
    SLOT_TIMES: `${env.SLOT_TIMES.join(", ")} (${env.SLOT_TIMEZONE})`,
  };
}

// `npx tsx pipeline/config.ts` prints the resolved config (secrets shown only as set/MISSING).
if (require.main === module) {
  console.log("Config loaded OK");
  console.table(summary());
}
