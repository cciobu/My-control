create extension if not exists "pgcrypto";

create type app_role as enum ('owner','admin','manager','worker','accountant');
create type finance_scope as enum ('personal','business');
create type transaction_type as enum ('income','expense','transfer','refund');

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  default_currency text not null default 'MDL',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  preferred_language text not null default 'ro',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table organization_members (
  organization_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role app_role not null default 'owner',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (organization_id, user_id)
);

create table accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  owner_id uuid not null references profiles(id),
  name text not null,
  scope finance_scope not null,
  currency text not null default 'MDL',
  opening_balance numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  owner_id uuid not null references profiles(id),
  account_id uuid not null references accounts(id) on delete restrict,
  scope finance_scope not null,
  type transaction_type not null,
  date date not null,
  description text not null,
  category text not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null,
  exchange_rate numeric(14,6) not null default 1,
  converted_amount numeric(14,2) not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table exchange_rates (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  currency text not null,
  reporting_currency text not null,
  rate numeric(14,6) not null check (rate > 0),
  date date not null,
  created_at timestamptz not null default now(),
  unique (organization_id, currency, reporting_currency, date)
);

create table clients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  owner_id uuid not null references profiles(id),
  full_name text not null,
  company_name text,
  phone text,
  email text,
  city text,
  address text,
  client_type text,
  lead_source text,
  status text not null default 'Lead',
  notes text,
  first_contact_date date,
  last_contact_date date,
  next_follow_up_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  owner_id uuid not null references profiles(id),
  client_id uuid references clients(id) on delete set null,
  name text not null,
  description text,
  category text,
  start_date date,
  deadline date,
  completion_date date,
  contract_value numeric(14,2) not null default 0,
  currency text not null default 'MDL',
  status text not null default 'New',
  advance_payment numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table project_expenses (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  category text not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null,
  date date not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table project_payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null,
  date date not null,
  payment_kind text not null default 'invoice',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table goals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  owner_id uuid not null references profiles(id),
  scope finance_scope not null,
  title text not null,
  description text,
  category text,
  goal_type text not null default 'numeric',
  start_date date,
  deadline date,
  target_value numeric(14,2),
  current_value numeric(14,2) not null default 0,
  priority text not null default 'Normal',
  status text not null default 'Active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table plans (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  owner_id uuid not null references profiles(id),
  goal_id uuid references goals(id) on delete set null,
  title text not null,
  description text,
  level text not null,
  period_start date,
  period_end date,
  priority text not null default 'Normal',
  status text not null default 'Active',
  completion numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  owner_id uuid not null references profiles(id),
  plan_id uuid references plans(id) on delete set null,
  goal_id uuid references goals(id) on delete set null,
  project_id uuid references projects(id) on delete set null,
  title text not null,
  description text,
  start_date timestamptz,
  deadline timestamptz,
  priority text not null default 'Normal',
  status text not null default 'To do',
  category text,
  estimated_minutes integer,
  actual_minutes integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  owner_id uuid not null references profiles(id),
  client_id uuid references clients(id) on delete set null,
  project_id uuid references projects(id) on delete set null,
  name text not null,
  category text,
  storage_provider text not null default 'supabase',
  storage_path text not null,
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table google_integrations (
  organization_id uuid primary key references organizations(id) on delete cascade,
  owner_id uuid not null references profiles(id) on delete cascade,
  refresh_token text,
  access_token text,
  access_token_expires_at timestamptz,
  google_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table google_integrations enable row level security;

create policy "owners manage google integration" on google_integrations for all
  using (
    owner_id = auth.uid()
    and organization_id in (
      select organization_id from organization_members
      where user_id = auth.uid() and role = 'owner'
    )
  )
  with check (owner_id = auth.uid());

alter table organizations enable row level security;
alter table profiles enable row level security;
alter table organization_members enable row level security;
alter table accounts enable row level security;
alter table transactions enable row level security;
alter table exchange_rates enable row level security;
alter table clients enable row level security;
alter table projects enable row level security;
alter table project_expenses enable row level security;
alter table project_payments enable row level security;
alter table goals enable row level security;
alter table plans enable row level security;
alter table tasks enable row level security;
alter table documents enable row level security;

create policy "members read organizations" on organizations for select using (
  exists (select 1 from organization_members m where m.organization_id = organizations.id and m.user_id = auth.uid())
);
create policy "profiles own or member" on profiles for select using (
  id = auth.uid() or exists (
    select 1 from organization_members a join organization_members b
      on a.organization_id = b.organization_id
    where a.user_id = auth.uid() and b.user_id = profiles.id
  )
);

create policy "members manage organization data" on organization_members for all using (
  organization_id in (select organization_id from organization_members where user_id = auth.uid())
) with check (
  organization_id in (select organization_id from organization_members where user_id = auth.uid())
);

create policy "members read scoped tables" on accounts for select using (
  organization_id in (select organization_id from organization_members where user_id = auth.uid())
);
create policy "owner and staff write business accounts" on accounts for all using (
  scope = 'business' and organization_id in (
    select organization_id from organization_members where user_id = auth.uid()
  )
) with check (scope = 'business');

create policy "owners read personal transactions" on transactions for select using (
  organization_id in (
    select organization_id from organization_members
    where user_id = auth.uid() and role = 'owner'
  )
);
create policy "members read business transactions" on transactions for select using (
  scope = 'business' and organization_id in (
    select organization_id from organization_members where user_id = auth.uid()
  )
);
