// Estructura de la base de datos. El instalador la crea sola.
// (Se puede correr varias veces sin romper nada.)
export const SCHEMA = `
create extension if not exists pgcrypto;

-- Negocios (cada cliente tuyo)
create table if not exists negocios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  nicho text not null,
  whatsapp_phone_id text unique,
  whatsapp_humano text,
  whatsapp_numero_bot text,
  created_at timestamptz default now()
);
alter table negocios add column if not exists whatsapp_phone_id text;
alter table negocios add column if not exists whatsapp_humano text;
alter table negocios add column if not exists whatsapp_numero_bot text;
alter table negocios drop column if exists instancia;
-- Datos que carga el dueño en "Mi negocio"
alter table negocios add column if not exists direccion text;
alter table negocios add column if not exists servicios jsonb;
alter table negocios add column if not exists horarios jsonb;
alter table negocios add column if not exists medios_pago jsonb;
alter table negocios add column if not exists promos jsonb;
alter table negocios add column if not exists datos_completos boolean default false;
alter table negocios add column if not exists datos_omitidos_at timestamptz;

-- Usuarios: quién es admin (vos) y quién es dueño de qué negocio
create table if not exists perfiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rol text not null default 'dueno' check (rol in ('admin', 'dueno')),
  negocio_id uuid references negocios(id) on delete cascade,
  email text,
  created_at timestamptz default now()
);

-- Ajustes (claves de Groq y WhatsApp). Nadie los puede leer desde el navegador.
create table if not exists ajustes (
  clave text primary key,
  valor text,
  updated_at timestamptz default now()
);

-- Todo lo que registra el bot
create table if not exists eventos (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid references negocios(id) on delete cascade,
  nicho text not null,
  tipo text not null,
  cliente text,
  telefono text,
  servicio text,
  monto numeric,
  profesional text,
  estado text,
  fecha timestamptz,
  nota text,
  created_at timestamptz default now()
);
create index if not exists eventos_negocio_idx on eventos (negocio_id, created_at desc);

-- Historial de chats
create table if not exists mensajes (
  id bigint generated always as identity primary key,
  negocio_id uuid references negocios(id) on delete cascade,
  telefono text not null,
  nombre text,
  rol text not null,
  texto text not null,
  wamid text unique,
  created_at timestamptz default now()
);
alter table mensajes add column if not exists wamid text unique;
alter table mensajes add column if not exists nombre text;
create index if not exists mensajes_negocio_idx on mensajes (negocio_id, created_at desc);

-- Clientes potenciales (agentes de Reclutación y Ventas). Solo los ve el administrador.
create table if not exists prospectos (
  id uuid primary key default gen_random_uuid(),
  origen_id text unique,
  nombre text not null,
  nicho text,
  ciudad text,
  direccion text,
  telefono text,
  web text,
  instagram text,
  email text,
  estado text not null default 'nuevo',
  mensaje text,
  notas text,
  contactado_at timestamptz,
  created_at timestamptz default now()
);
create index if not exists prospectos_estado_idx on prospectos (estado, created_at desc);

-- Funciones de permisos
create or replace function public.es_admin() returns boolean
  language sql stable security definer set search_path = public
  as $$ select exists (select 1 from perfiles where user_id = auth.uid() and rol = 'admin') $$;
create or replace function public.mi_negocio() returns uuid
  language sql stable security definer set search_path = public
  as $$ select negocio_id from perfiles where user_id = auth.uid() $$;
grant execute on function public.es_admin() to authenticated;
grant execute on function public.mi_negocio() to authenticated;

-- Seguridad: cada dueño ve SOLO su negocio. Vos (admin) ves todo.
alter table negocios enable row level security;
alter table perfiles enable row level security;
alter table ajustes  enable row level security;
alter table eventos  enable row level security;
alter table mensajes enable row level security;
alter table prospectos enable row level security;

drop policy if exists "panel lee negocios" on negocios;
drop policy if exists "panel lee eventos" on eventos;
drop policy if exists "ver negocios" on negocios;
drop policy if exists "ver perfiles" on perfiles;
drop policy if exists "ver eventos" on eventos;
drop policy if exists "ver mensajes" on mensajes;
drop policy if exists "ver prospectos" on prospectos;

create policy "ver negocios" on negocios for select to authenticated using (es_admin() or id = mi_negocio());
create policy "ver perfiles" on perfiles for select to authenticated using (user_id = auth.uid() or es_admin());
create policy "ver eventos"  on eventos  for select to authenticated using (es_admin() or negocio_id = mi_negocio());
create policy "ver mensajes" on mensajes for select to authenticated using (es_admin() or negocio_id = mi_negocio());
create policy "ver prospectos" on prospectos for select to authenticated using (es_admin());

-- Tiempo real
do $$ begin alter publication supabase_realtime add table eventos;  exception when others then null; end $$;
do $$ begin alter publication supabase_realtime add table mensajes; exception when others then null; end $$;
`;
