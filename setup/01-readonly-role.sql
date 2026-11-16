-- Vantage video studio: dedicated read-only Postgres role.
-- Run ONCE in the Supabase SQL editor of project `recruitLens` (sytbbdmrkzfrpqtmioiv).
-- Replace <STRONG_PASSWORD> first (letters+digits only avoids URL-encoding issues).
--
-- What it does:
--   * creates login role `video_readonly`: no superuser/createdb/createrole, not in any other role
--   * every session is forced read-only, with a 15s statement timeout
--   * SELECT on exactly 8 non-personal tables, nothing else
--   * one RLS policy per table, scoped TO video_readonly only, so app users (anon/authenticated)
--     are not affected in any way
--
-- Personal tables (profiles, subscriptions, user_companies, leetcode_*, alert_*,
-- focus_sessions, auth.*) get NO grant and stay unreachable.

begin;

create role video_readonly
  with login password '<STRONG_PASSWORD>'
  nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls
  connection limit 5;

alter role video_readonly set default_transaction_read_only = on;
alter role video_readonly set statement_timeout = '15s';
alter role video_readonly set idle_in_transaction_session_timeout = '30s';

grant usage on schema public to video_readonly;

grant select on
  public.lc_companies,
  public.lc_questions,
  public.lc_topics,
  public.lc_question_topics,
  public.lc_company_questions,
  public.job_postings,
  public.internship_postings,
  public.company_domains
to video_readonly;

create policy video_readonly_select on public.lc_companies         for select to video_readonly using (true);
create policy video_readonly_select on public.lc_questions         for select to video_readonly using (true);
create policy video_readonly_select on public.lc_topics            for select to video_readonly using (true);
create policy video_readonly_select on public.lc_question_topics   for select to video_readonly using (true);
create policy video_readonly_select on public.lc_company_questions for select to video_readonly using (true);
create policy video_readonly_select on public.job_postings         for select to video_readonly using (true);
create policy video_readonly_select on public.internship_postings  for select to video_readonly using (true);
create policy video_readonly_select on public.company_domains      for select to video_readonly using (true);

commit;

-- Then put this in videoTrial/.env (Supabase dashboard → Connect → Session pooler shows the host):
-- SUPABASE_READONLY_DB_URL=postgresql://video_readonly.sytbbdmrkzfrpqtmioiv:<STRONG_PASSWORD>@<pooler-host>:5432/postgres
--
-- To undo everything later:
--   drop policy video_readonly_select on public.lc_companies;  (…repeat for the 8 tables…)
--   revoke all on all tables in schema public from video_readonly;
--   revoke usage on schema public from video_readonly;
--   drop role video_readonly;
