-- Bookings and call-back requests. Written only by the server (secret key) after the user
-- presses Confirm / Request call back. The browser never talks to these tables.

create table public.bookings (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  experience_slug text not null check (char_length(experience_slug) <= 120),
  option_id       text not null check (char_length(option_id) <= 120),
  option_name     text not null check (char_length(option_name) <= 200),
  jump_date       date not null,
  people          int  not null check (people between 1 and 20),
  unit_price      numeric(12, 2) not null check (unit_price >= 0),
  total_price     numeric(12, 2) not null check (total_price >= 0),
  currency        text not null check (char_length(currency) between 1 and 8),
  customer_name   text not null check (char_length(customer_name) between 1 and 120),
  customer_phone  text not null check (char_length(customer_phone) between 6 and 32),
  customer_email  text check (customer_email is null or char_length(customer_email) <= 200),
  notes           text check (notes is null or char_length(notes) <= 1000),
  status          text not null default 'pending'
                  check (status in ('pending', 'confirmed', 'cancelled')),
  chat_id         text check (chat_id is null or char_length(chat_id) <= 120)
);

create index bookings_created_at_idx on public.bookings (created_at desc);

create table public.callback_requests (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  name           text not null check (char_length(name) between 1 and 120),
  phone          text not null check (char_length(phone) between 6 and 32),
  topic          text check (topic is null or char_length(topic) <= 1000),
  reason         text not null default 'user_request'
                 check (reason in ('user_request', 'unknown_answer', 'model_error')),
  experience_slug text check (experience_slug is null or char_length(experience_slug) <= 120),
  status         text not null default 'new' check (status in ('new', 'called', 'closed')),
  chat_id        text check (chat_id is null or char_length(chat_id) <= 120)
);

create index callback_requests_created_at_idx on public.callback_requests (created_at desc);

-- RLS on, no policies, and no grants for browser roles: only the secret key (service_role) writes.
alter table public.bookings enable row level security;
alter table public.callback_requests enable row level security;
revoke all on table public.bookings from anon, authenticated;
revoke all on table public.callback_requests from anon, authenticated;
