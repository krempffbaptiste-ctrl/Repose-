create table users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null,
  role text not null check (role in ('admin','entrepreneur')),
  password_hash text,
  disabled_at timestamptz,
  created_at timestamptz not null default now()
);
create table sessions (
  token_hash text primary key,
  user_id uuid not null references users on delete cascade,
  expires_at timestamptz not null
);
create table invitations (
  token_hash text primary key,
  user_id uuid not null references users on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz
);

create table offers (
  id text primary key,
  program text not null check (program in ('START','GROW','SCALE')),
  name text not null,
  position int not null,
  price_cents int not null check (price_cents >= 0),
  currency char(3) not null default 'EUR',
  billing text not null check (billing in ('free','monthly')),
  variable_rate_bp int not null default 0 check (variable_rate_bp between 0 and 3000),
  summary text not null,
  is_hypothesis boolean not null default true,
  updated_at timestamptz not null default now()
);
-- Tarifs = hypothèses de lancement, modifiables dans /admin/offres.
insert into offers (id, program, name, position, price_cents, billing, variable_rate_bp, summary) values
 ('start','START','START',1,0,'free',0,'Diagnostic et premières recommandations écrites'),
 ('grow','GROW','GROW Essentiel',2,14900,'monthly',0,'Une séance de travail par mois et un suivi de vos missions'),
 ('grow-plus','GROW','GROW Plus',3,34900,'monthly',0,'Deux séances par mois et une demi-journée de production'),
 ('scale','SCALE','SCALE',4,90000,'monthly',1000,'Accompagnement stratégique, part fixe et part variable plafonnée');

create table dossiers (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  user_id uuid references users on delete set null,
  first_name text not null, last_name text not null, email text not null, phone text, location text,
  project_name text not null, pitch text not null, sector text not null,
  maturity text not null check (maturity in ('idee','validation','lancement','activite','croissance')),
  goals text not null, difficulties text not null, support text[] not null default '{}',
  program_interest text not null check (program_interest in ('START','GROW','SCALE','NSP')),
  status text not null default 'nouveau' check (status in ('nouveau','a_letude','diagnostic','accompagne','termine','decline')),
  stage text not null default 'discover' check (stage in ('discover','build','grow','scale')),
  offer_id text references offers,
  is_pilot boolean not null default false,
  accompanied_since date,
  admin_notes text not null default '',
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_contact_at timestamptz not null default now()
);
create index on dossiers (status, created_at desc);
create index on dossiers (user_id);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers on delete cascade,
  topic text not null,
  mode text not null check (mode in ('visio','telephone','presentiel')),
  starts_at timestamptz,
  message text not null default '',
  status text not null check (status in ('demande','confirme','realise','annule')),
  requested_by text not null check (requested_by in ('admin','entrepreneur')),
  created_at timestamptz not null default now(),
  check (status in ('demande','annule') or starts_at is not null)
);
create index on appointments (dossier_id);
create index on appointments (status, starts_at);

create table missions (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers on delete cascade,
  stage text not null check (stage in ('discover','build','grow','scale')),
  title text not null,
  status text not null default 'a_faire' check (status in ('a_faire','en_cours','livree')),
  due_date date,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  unique (dossier_id, stage, title)
);

create table results (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references dossiers on delete cascade,
  indicator text not null, unit text not null,
  baseline numeric not null, value numeric not null,
  period text not null, evidence text not null check (length(evidence) >= 5),
  verified_at timestamptz,
  client_consent_at timestamptz,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  -- Règle d'honnêteté : rien n'est publié sans vérification ni accord du client.
  constraint results_publication check (not published or (verified_at is not null and client_consent_at is not null))
);

create table messages (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text not null, subject text not null, body text not null,
  consent_at timestamptz not null, handled_at timestamptz, created_at timestamptz not null default now()
);
create table audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references users on delete set null,
  action text not null, target text not null, created_at timestamptz not null default now()
);
create table rate_limits (key text primary key, count int not null, reset_at timestamptz not null);
