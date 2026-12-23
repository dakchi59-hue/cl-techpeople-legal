create table if not exists applications (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text,
  position_id text not null,
  position_title text not null,
  linkedin_url text,
  portfolio_url text,
  cover_letter text not null,
  experience_years text,
  available_from text,
  privacy_accepted boolean not null default false
);

create index if not exists applications_email_idx on applications (email);
create index if not exists applications_created_at_idx on applications (created_at desc);
