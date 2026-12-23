alter table job_ads add column if not exists contract_type text not null default '';
alter table job_ads add column if not exists country text not null default 'Deutschland';
alter table job_ads add column if not exists city text not null default '';
alter table job_ads add column if not exists remote boolean not null default false;
alter table job_ads add column if not exists remote_scope text not null default '';
alter table job_ads add column if not exists client_company text not null default '';
alter table job_ads add column if not exists client_first_name text not null default '';
alter table job_ads add column if not exists client_last_name text not null default '';
alter table job_ads add column if not exists client_profession text not null default '';
alter table job_ads add column if not exists client_email text not null default '';
alter table job_ads add column if not exists client_phone text not null default '';
alter table job_ads add column if not exists mission text not null default '';
alter table job_ads add column if not exists profile text not null default '';
alter table job_ads add column if not exists brand_mode text not null default 'org';
alter table job_ads add column if not exists contact_first_name text not null default '';
alter table job_ads add column if not exists contact_last_name text not null default '';
alter table job_ads add column if not exists contact_profession text not null default '';
alter table job_ads add column if not exists contact_email text not null default '';
alter table job_ads add column if not exists contact_phone text not null default '';
alter table job_ads add column if not exists reference text not null default '';
alter table job_ads add column if not exists active boolean not null default true;

create table if not exists client_companies (
  id bigserial primary key,
  name text not null unique
);

create table if not exists client_contacts (
  id bigserial primary key,
  company_id bigint not null references client_companies(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  profession text not null default '',
  email text not null default '',
  phone text not null default ''
);

create table if not exists job_screening_questions (
  id bigserial primary key,
  job_id bigint not null references job_ads(id) on delete cascade,
  question text not null,
  kind text not null default 'yes_no',
  choices text not null default '',
  active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists job_screening_meta (
  job_id bigint primary key references job_ads(id) on delete cascade,
  confirmed_at timestamptz
);

create table if not exists job_ads_drafts (
  job_id bigint primary key references job_ads(id) on delete cascade,
  brand_mode text not null default 'org',
  tone text not null default 'professional',
  hint text not null default '',
  meta_primary text not null default '',
  meta_headline text not null default '',
  meta_cta text not null default '',
  tiktok_hook text not null default '',
  tiktok_script text not null default '',
  tiktok_caption text not null default '',
  tiktok_hashtags text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists job_ad_media (
  id bigserial primary key,
  job_id bigint not null references job_ads(id) on delete cascade,
  kind text not null check (kind in ('image', 'video')),
  filename text not null,
  mime text not null,
  content bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists platform_configs (
  service text primary key,
  config jsonb not null default '{}'::jsonb,
  secrets jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists custom_platforms (
  id text primary key,
  label text not null,
  base_url text not null default '',
  notes text not null default '',
  api_key_encrypted text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists meta_publish_log (
  id bigserial primary key,
  job_id bigint not null references job_ads(id) on delete cascade,
  status text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);
