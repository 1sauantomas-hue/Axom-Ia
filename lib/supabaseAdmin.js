// Cliente de Supabase con permiso total. SOLO se usa en el servidor.
import { createClient } from "@supabase/supabase-js";
import { entorno } from "./entorno";

const { supabaseUrl, claveSecreta } = entorno();

export const supabaseAdmin =
  supabaseUrl && claveSecreta ? createClient(supabaseUrl, claveSecreta, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
