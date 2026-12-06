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

drop policy if exists "panel lee negocios" on negocios;
drop policy if exists "panel lee eventos" on eventos;
drop policy if exists "ver negocios" on negocios;
drop policy if exists "ver perfiles" on perfiles;
drop policy if exists "ver eventos" on eventos;
drop policy if exists "ver mensajes" on mensajes;

create policy "ver negocios" on negocios for select to authenticated using (es_admin() or id = mi_negocio());
create policy "ver perfiles" on perfiles for select to authenticated using (user_id = auth.uid() or es_admin());
create policy "ver eventos"  on eventos  for select to authenticated using (es_admin() or negocio_id = mi_negocio());
create policy "ver mensajes" on mensajes for select to authenticated using (es_admin() or negocio_id = mi_negocio());

-- Tiempo real
do $$ begin alter publication supabase_realtime add table eventos;  exception when others then null; end $$;
do $$ begin alter publication supabase_realtime add table mensajes; exception when others then null; end $$;

-- ================= LA OFICINA: TIENDA ONLINE CON AGENTES =================
-- Productos que investigan, suben, venden o cortan los agentes
create table if not exists tienda_productos (
  id uuid primary key default gen_random_uuid(),
  shopify_id text unique,
  variante_id text,
  titulo text not null,
  descripcion text,
  categoria text,
  estado text not null default 'investigando', -- investigando | subiendo | vendiendo | cortado
  precio numeric,
  precio_tachado numeric,
  costo numeric,
  puntaje int,
  motivo text,
  ventas int default 0,
  ingresos numeric default 0,
  ultima_venta timestamptz,
  cambios int default 0,
  ultimo_cambio timestamptz,
  link text,
  publicado_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table tienda_productos add column if not exists link text;

-- Videos / contenido que crea el agente de contenido
create table if not exists tienda_contenido (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid references tienda_productos(id) on delete set null,
  padre_id uuid,
  plataforma text default 'tiktok',
  estado text not null default 'creando', -- creando | listo | publicado | pego | descartado
  gancho text,
  guion text,
  texto_post text,
  hashtags text,
  vistas int default 0,
  ventas int default 0,
  link text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- CRM: clientes
create table if not exists tienda_clientes (
  id uuid primary key default gen_random_uuid(),
  shopify_id text unique,
  nombre text,
  email text,
  telefono text,
  origen text,
  estado text default 'nuevo', -- nuevo | conversando | compro | recurrente
  compras int default 0,
  gastado numeric default 0,
  ultimo_contacto timestamptz,
  created_at timestamptz default now()
);
create unique index if not exists tienda_clientes_tel on tienda_clientes (telefono) where telefono is not null;

-- Ventas
create table if not exists tienda_ventas (
  id uuid primary key default gen_random_uuid(),
  shopify_id text unique,
  numero text,
  cliente_id uuid references tienda_clientes(id) on delete set null,
  cliente text,
  total numeric default 0,
  costo numeric default 0,
  items jsonb,
  recuperada boolean default false,
  canal text,
  created_at timestamptz default now()
);
create index if not exists tienda_ventas_fecha on tienda_ventas (created_at desc);

-- Carritos abandonados
create table if not exists tienda_carritos (
  id uuid primary key default gen_random_uuid(),
  shopify_id text unique,
  cliente text,
  email text,
  telefono text,
  total numeric default 0,
  items jsonb,
  link text,
  estado text default 'abierto', -- abierto | abandonado | contactado | recuperado | comprado | perdido
  contactado_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Chats del vendedor y de atención
create table if not exists tienda_chats (
  id bigint generated always as identity primary key,
  telefono text not null,
  nombre text,
  rol text not null, -- user | assistant
  agente text,       -- vendedor | atencion
  texto text not null,
  wamid text unique,
  created_at timestamptz default now()
);
create index if not exists tienda_chats_tel on tienda_chats (telefono, created_at desc);

-- Reclamos, envíos y devoluciones
create table if not exists tienda_casos (
  id uuid primary key default gen_random_uuid(),
  telefono text,
  cliente text,
  tipo text,   -- reclamo | envio | devolucion | otro
  estado text default 'abierto', -- abierto | resuelto | necesita_al_dueno
  resumen text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Qué está haciendo cada agente AHORA
create table if not exists tienda_agentes (
  id text primary key,
  nombre text,
  rol text,
  estado text default 'trabajando',
  tarea text,
  foco text,
  ciclos bigint default 0,
  hechas bigint default 0,
  latido timestamptz default now()
);

-- Todo lo que hacen (el feed en vivo de la oficina)
create table if not exists tienda_actividad (
  id bigint generated always as identity primary key,
  agente text not null,
  tipo text default 'info', -- info | venta | alerta | corte | idea | orden
  texto text not null,
  created_at timestamptz default now()
);
create index if not exists tienda_actividad_fecha on tienda_actividad (created_at desc);

-- Cosas que te dejan para aprobar (no frenan a nadie)
create table if not exists tienda_aprobaciones (
  id uuid primary key default gen_random_uuid(),
  agente text,
  tipo text,      -- publicar_producto | cortar_producto | otro
  titulo text,
  detalle text,
  ref_id uuid,
  urgente boolean default false,
  estado text default 'pendiente', -- pendiente | aprobado | rechazado
  created_at timestamptz default now(),
  resuelto_at timestamptz
);

alter table tienda_productos    enable row level security;
alter table tienda_contenido    enable row level security;
alter table tienda_clientes     enable row level security;
alter table tienda_ventas       enable row level security;
alter table tienda_carritos     enable row level security;
alter table tienda_chats        enable row level security;
alter table tienda_casos        enable row level security;
alter table tienda_agentes      enable row level security;
alter table tienda_actividad    enable row level security;
alter table tienda_aprobaciones enable row level security;
do $$ declare t text; begin
  foreach t in array array['tienda_productos','tienda_contenido','tienda_clientes','tienda_ventas','tienda_carritos','tienda_chats','tienda_casos','tienda_agentes','tienda_actividad','tienda_aprobaciones'] loop
    execute format('drop policy if exists "admin ve %1$s" on %1$s', t);
    execute format('create policy "admin ve %1$s" on %1$s for select to authenticated using (es_admin())', t);
    begin execute format('alter publication supabase_realtime add table %s', t); exception when others then null; end;
  end loop;
end $$;
`;
