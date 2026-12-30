-- Moktar Enterprise v2.2 — Safe & Idempotent Supabase Schema
-- এই স্ক্রিপ্টটি একাধিকবার রান করলেও কোনো error আসবে না

create table if not exists public.profiles (
  id text primary key,
  full_name text not null,
  role text not null check (role in ('owner', 'collector')),
  pin_code text not null default '1234',
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id int primary key default 1,
  business_name text not null default 'Moktar Enterprise',
  owner_name text not null default 'ইসরাফিল হাসান',
  owner_phone text default '01700-000000',
  address text default 'গাজীপুর, বাংলাদেশ',
  unit_rate numeric(12,2) not null default 10,
  updated_at timestamptz not null default now()
);

create table if not exists public.tenants (
  id text primary key,
  room_no text not null,
  name text not null,
  phone text default '',
  nid text default '',
  move_in_date text default '',
  base_rent numeric(12,2) not null default 0,
  water_bill numeric(12,2) not null default 0,
  gas_bill numeric(12,2) not null default 0,
  service_charge numeric(12,2) not null default 0,
  last_meter_reading numeric(12,2) not null default 0,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.bills (
  id text primary key,
  tenant_id text not null references public.tenants(id) on delete cascade,
  billing_month text not null,
  prev_meter numeric(12,2) not null default 0,
  curr_meter numeric(12,2) not null default 0,
  unit_rate numeric(12,2) not null default 10,
  electricity_bill numeric(12,2) not null default 0,
  base_rent numeric(12,2) not null default 0,
  water_bill numeric(12,2) not null default 0,
  gas_bill numeric(12,2) not null default 0,
  service_charge numeric(12,2) not null default 0,
  other_charge numeric(12,2) not null default 0,
  previous_due numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  paid_amount numeric(12,2) not null default 0,
  due_amount numeric(12,2) not null default 0,
  status text not null default 'unpaid',
  created_by text default 'System',
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id text primary key,
  bill_id text not null references public.bills(id) on delete cascade,
  tenant_id text not null references public.tenants(id) on delete cascade,
  amount numeric(12,2) not null default 0,
  payment_method text not null default 'Cash',
  collected_by text default 'Collector',
  collected_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id text primary key,
  actor_name text not null,
  actor_role text not null,
  action text not null,
  details text default '',
  created_at timestamptz not null default now()
);

-- Default profiles & settings
insert into public.profiles (id, full_name, role, pin_code) values
  ('owner-1', 'ইসরাফিল হাসান (মালিক)', 'owner', '1234'),
  ('col-1', 'ম্যানেজার / কালেক্টর', 'collector', '0000')
on conflict (id) do nothing;

insert into public.app_settings (id, business_name, owner_name, owner_phone, address, unit_rate)
values (1, 'Moktar Enterprise', 'ইসরাফিল হাসান', '01700-000000', 'গাজীপুর, বাংলাদেশ', 10)
on conflict (id) do nothing;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.app_settings enable row level security;
alter table public.tenants enable row level security;
alter table public.bills enable row level security;
alter table public.payments enable row level security;
alter table public.audit_logs enable row level security;

-- Safe policy recreation
drop policy if exists "Allow all read/write for demo" on public.profiles;
drop policy if exists "Allow all read/write for demo" on public.app_settings;
drop policy if exists "Allow all read/write for demo" on public.tenants;
drop policy if exists "Allow all read/write for demo" on public.bills;
drop policy if exists "Allow all read/write for demo" on public.payments;
drop policy if exists "Allow all read/write for demo" on public.audit_logs;

create policy "Allow all read/write for demo" on public.profiles for all using (true) with check (true);
create policy "Allow all read/write for demo" on public.app_settings for all using (true) with check (true);
create policy "Allow all read/write for demo" on public.tenants for all using (true) with check (true);
create policy "Allow all read/write for demo" on public.bills for all using (true) with check (true);
create policy "Allow all read/write for demo" on public.payments for all using (true) with check (true);
create policy "Allow all read/write for demo" on public.audit_logs for all using (true) with check (true);
