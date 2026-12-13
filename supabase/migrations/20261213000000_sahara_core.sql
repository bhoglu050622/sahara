-- Sahara core tables for families, morning calls, reps, and safety stops.
-- Service role writes from the app server. Authenticated caregivers read their own family.

create extension if not exists pgcrypto;

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  created_at timestamptz not null default now()
);

create table if not exists public.elders (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  full_name text not null,
  preferred_salutation text not null default 'Papa ji',
  age int check (age between 40 and 120),
  city text not null,
  phone_e164 text not null unique,
  locale_code text not null default 'hi-Latn',
  daily_call_time time not null default '07:15:00',
  timezone text not null default 'Asia/Kolkata',
  recovery_focus text not null default 'Week-3 Knee & Mobility',
  created_at timestamptz not null default now()
);

create table if not exists public.caregivers (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  elder_id uuid references public.elders (id) on delete cascade,
  auth_user_id uuid unique references auth.users (id) on delete cascade,
  full_name text not null,
  relation text not null default 'Son',
  city text,
  whatsapp_e164 text unique,
  is_primary boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.physio_programs (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid not null references public.elders (id) on delete cascade,
  physio_name text not null default 'Dr. Neha Mehta',
  title text not null,
  week_number int not null default 3,
  exercises jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid not null references public.elders (id) on delete cascade,
  program_id uuid references public.physio_programs (id),
  channel text not null check (channel in ('phone_exotel', 'video_livekit')),
  status text not null check (status in ('scheduled', 'ringing', 'in_progress', 'paused_safety', 'completed', 'missed')),
  started_at timestamptz default now(),
  ended_at timestamptz,
  adherence_pct numeric(5, 2) default 0,
  livekit_room_name text
);

create table if not exists public.rep_events (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  exercise_id text not null,
  rep_index int not null,
  peak_angle numeric(6, 2),
  duration_ms int,
  source text not null check (source in ('mediapipe', 'voice_confirm', 'manual_tap')),
  recorded_at timestamptz not null default now()
);

create table if not exists public.safety_events (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  elder_id uuid references public.elders (id) on delete cascade,
  trigger_type text not null check (trigger_type in ('dtmf_9', 'keyword_ruko', 'ui_stop_9', 'pain_bahut', 'red_flag_phrase')),
  interrupt_latency_ms int,
  transcript_snippet text,
  created_at timestamptz not null default now()
);

create table if not exists public.whatsapp_messages (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid references public.elders (id) on delete cascade,
  caregiver_id uuid references public.caregivers (id),
  direction text not null check (direction in ('outbound', 'inbound')),
  body text,
  wa_message_id text,
  wa_status text,
  created_at timestamptz not null default now()
);

create table if not exists public.otp_requests (
  id uuid primary key default gen_random_uuid(),
  phone_e164 text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_elders_family on public.elders (family_id);
create index if not exists idx_sessions_elder on public.sessions (elder_id, started_at desc);
create index if not exists idx_rep_events_session on public.rep_events (session_id);
create index if not exists idx_whatsapp_elder on public.whatsapp_messages (elder_id, created_at desc);

alter table public.families enable row level security;
alter table public.elders enable row level security;
alter table public.caregivers enable row level security;
alter table public.physio_programs enable row level security;
alter table public.sessions enable row level security;
alter table public.rep_events enable row level security;
alter table public.safety_events enable row level security;
alter table public.whatsapp_messages enable row level security;
alter table public.otp_requests enable row level security;

create policy "caregiver_read_family" on public.families
  for select using (
    exists (
      select 1 from public.caregivers c
      where c.family_id = families.id and c.auth_user_id = auth.uid()
    )
  );

create policy "caregiver_read_elders" on public.elders
  for select using (
    exists (
      select 1 from public.caregivers c
      where c.elder_id = elders.id and c.auth_user_id = auth.uid()
    )
  );

create policy "caregiver_read_self" on public.caregivers
  for select using (auth_user_id = auth.uid());

create policy "caregiver_read_programs" on public.physio_programs
  for select using (
    exists (
      select 1 from public.caregivers c
      where c.elder_id = physio_programs.elder_id and c.auth_user_id = auth.uid()
    )
  );

create policy "caregiver_read_sessions" on public.sessions
  for select using (
    exists (
      select 1 from public.caregivers c
      where c.elder_id = sessions.elder_id and c.auth_user_id = auth.uid()
    )
  );

create policy "caregiver_read_whatsapp" on public.whatsapp_messages
  for select using (
    exists (
      select 1 from public.caregivers c
      where c.elder_id = whatsapp_messages.elder_id and c.auth_user_id = auth.uid()
    )
  );
