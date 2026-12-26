-- FOURTEEN ASSOCIATION: retire abandoned Web Push infrastructure.
-- Forward cleanup for projects where 20261226_v5_web_push_notifications.sql was already applied.
-- Does not affect member, payment, dues, fine, fund or investment ledgers.

drop function if exists public.remove_my_push_subscription(text);
drop function if exists public.save_my_push_subscription(jsonb);
drop table if exists public.association_push_subscriptions;
