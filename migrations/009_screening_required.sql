alter table job_screening_questions add column if not exists required boolean not null default true;

create table if not exists application_screening_answers (
  id bigserial primary key,
  application_id bigint not null references applications(id) on delete cascade,
  question_id bigint,
  question text not null,
  answer text not null default '',
  required boolean not null default true
);

create index if not exists application_screening_answers_app_idx
  on application_screening_answers (application_id);
