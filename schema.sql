create table customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique check (phone ~ '^[0-9]{10}$'),
  stamps int not null default 0 check (stamps between 0 and 10),
  last_stamp timestamptz
);
create table events (
  id bigserial primary key,
  customer_id uuid not null references customers(id),
  type text not null check (type in ('stamp','reward')),
  at timestamptz not null default now()
);
