create table if not exists users (
  id bigserial primary key,
  email text not null unique,
  password_hash text not null,
  role text not null check (role in ('user', 'admin')),
  email_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists email_tokens (
  token text primary key,
  user_id bigint not null references users(id) on delete cascade,
  purpose text not null,
  expires_at timestamptz not null,
  used_at timestamptz
);

create table if not exists profiles (
  user_id bigint primary key references users(id) on delete cascade,
  academic_title text not null default '',
  profession text not null default '',
  gender text not null default '',
  first_name text not null default '',
  last_name text not null default '',
  birth_date text not null default '',
  nationality text not null default '',
  available_from text not null default '',
  description text not null default '',
  country text not null default '',
  street text not null default '',
  district text not null default '',
  postal_code text not null default '',
  city text not null default '',
  phone text not null default '',
  phone_alt text not null default '',
  website text not null default '',
  cv_parse_note text not null default ''
);

create table if not exists profile_experience (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  date_from text not null default '',
  date_to text not null default '',
  employer text not null default '',
  position text not null default '',
  description text not null default ''
);

create table if not exists profile_education (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  date_from text not null default '',
  date_to text not null default '',
  institution text not null default '',
  diploma text not null default '',
  description text not null default ''
);

create table if not exists profile_training (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  trained_on text not null default '',
  title text not null default '',
  provider text not null default '',
  description text not null default ''
);

create table if not exists profile_languages (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  language text not null default '',
  level text not null default ''
);

create table if not exists profile_skills (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  name text not null default '',
  kind text not null default 'skill',
  years text not null default ''
);

create table if not exists documents (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  kind text not null check (kind in ('cv', 'diplome', 'attestations')),
  title text not null,
  description text not null default '',
  filename text not null,
  mime text not null,
  size_bytes integer not null,
  content bytea not null,
  created_at timestamptz not null default now()
);

create table if not exists job_ads (
  id bigserial primary key,
  title text not null,
  location text not null default '',
  employment_type text not null default '',
  focus text not null default '',
  summary text not null default '',
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table applications add column if not exists user_id bigint references users(id);

create index if not exists documents_user_idx on documents (user_id, kind);
create index if not exists job_ads_created_idx on job_ads (created_at desc);
