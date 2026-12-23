create table if not exists page_texts (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table if not exists trainings (
  id bigserial primary key,
  slug text not null unique,
  title text not null,
  summary text not null,
  body text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists products (
  id bigserial primary key,
  slug text not null unique,
  title text not null,
  summary text not null default '',
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists cms_flags (
  name text primary key,
  value text not null
);
