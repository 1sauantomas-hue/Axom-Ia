// Lee las claves que pone Vercel automáticamente al conectar Supabase.
// Acepta los nombres nuevos y los viejos, así funciona de cualquier forma que lo conectes.
export function entorno() {
  const e = process.env;
  return {
    supabaseUrl: e.NEXT_PUBLIC_SUPABASE_URL || e.SUPABASE_URL || "",
    clavePublica:
      e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || e.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      e.SUPABASE_PUBLISHABLE_KEY || e.SUPABASE_ANON_KEY || "",
    claveSecreta: e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY || "",
    postgresUrl: e.POSTGRES_URL_NON_POOLING || e.POSTGRES_URL || e.DATABASE_URL || "",
    adminEmail: (e.ADMIN_EMAIL || "").trim().toLowerCase(),
    urlPublica: e.URL_PUBLICA || (e.VERCEL_PROJECT_PRODUCTION_URL ? `https://${e.VERCEL_PROJECT_PRODUCTION_URL}` : ""),
  };
}
