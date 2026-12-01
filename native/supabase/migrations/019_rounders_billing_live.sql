-- Rounders: allow live-mode Stripe billing alongside test mode.
-- Customers are kept per mode (a test cus_ id does not exist in live mode), subscriptions and
-- events record the mode they came from, and only rows of the current mode grant access.
alter table public.rounders_customers add column if not exists livemode boolean not null default false;
alter table public.rounders_customers drop constraint if exists rounders_customers_pkey;
alter table public.rounders_customers add primary key (user_id, livemode);
alter table public.rounders_subscriptions drop constraint if exists rounders_subscriptions_livemode_check;
alter table public.rounders_stripe_events drop constraint if exists rounders_stripe_events_livemode_check;
create index if not exists rounders_subscriptions_user_mode on public.rounders_subscriptions (user_id, livemode);
