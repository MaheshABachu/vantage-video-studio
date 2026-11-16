-- Vantage video studio: give the dedicated TEST account permanent app access,
-- so captures don't hit the paywall after the 3-day trial.
-- Run in the Supabase SQL editor of project `recruitLens`. Replace <TEST_ACCOUNT_EMAIL>.
--
-- has_app_access_for() grants access when subscriptions.status is trialing/active/past_due.
-- This row has no Stripe ids, so no Stripe webhook will ever touch it.

insert into public.subscriptions (user_id, status, current_period_end, has_used_trial)
select id, 'active', timestamptz '2099-01-01', true
from auth.users
where email = '<TEST_ACCOUNT_EMAIL>'
on conflict (user_id) do update
  set status = 'active',
      current_period_end = excluded.current_period_end,
      updated_at = now();

-- Check: should return one row with has_access = true
select u.email, s.status, public.has_app_access_for(u.id) as has_access
from auth.users u
join public.subscriptions s on s.user_id = u.id
where u.email = '<TEST_ACCOUNT_EMAIL>';

-- To undo: delete from public.subscriptions where user_id = (select id from auth.users where email = '<TEST_ACCOUNT_EMAIL>');
