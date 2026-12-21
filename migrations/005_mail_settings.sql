create table if not exists mail_settings (
  id integer primary key check (id = 1),
  host text not null default '',
  port integer not null default 465,
  encryption text not null default 'ssl' check (encryption in ('ssl', 'starttls', 'none')),
  username text not null default '',
  password_encrypted text not null default '',
  sender text not null default '',
  reply_to text not null default '',
  contact_to text not null default '',
  updated_at timestamptz not null default now()
);
