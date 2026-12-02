import { entorno } from "./entorno";
export function urlBase(req) {
  return entorno().urlPublica || new URL(req.url).origin;
}
