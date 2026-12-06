# AXOM IA

Asistente de WhatsApp con IA + panel para negocios, personalizado por rubro. 100% gratis y legal.

👉 **Para instalarlo, seguí [INSTALAR.md](INSTALAR.md).** No hace falta saber programar.

🐶 **DROPSHIPPING CON 0 PESOS:** `npm run oficina` → guía en [README_PARA_MI_DUEÑO.md](README_PARA_MI_DUEÑO.md).

🏢 **LA OFICINA:** 7 agentes de IA que hacen crecer una tienda Shopify todo el día, sin horarios. Guía: [OFICINA.md](OFICINA.md).

- **Panel y bot:** Next.js + Tailwind, publicado en Vercel
- **Base de datos y usuarios:** Supabase (se conecta sola desde Vercel)
- **WhatsApp:** WhatsApp Cloud API oficial de Meta
- **IA:** Groq

## Páginas
| Dirección | Quién la usa | Para qué |
|---|---|---|
| `/instalar` | Vos | Instalación guiada y "Probar que todo funciona" |
| `/admin` | Vos | Clientes, ajustes (claves) y estado del sistema |
| `/tienda` | Vos (PC) | LA OFICINA: panel en vivo, agentes, productos, contenido, clientes y plata |
| `/crm` | Vos (celular) | CRM que se actualiza solo: ventas, clientes nuevos, carritos recuperados |
| `/probar` | Vos | Chatear con el bot sin WhatsApp |
| `/demo` | Vos, para mostrar | Panel de ejemplo con datos ficticios |
| `/entrar` | Dueño del negocio | Ingresar con email y contraseña |
| `/panel` | Dueño del negocio | Turnos, ventas, mensajes |
| `/mi-negocio` | Dueño del negocio | Datos del negocio en 3 pasos |
| `/olvide` | Dueño del negocio | Recuperar la contraseña por WhatsApp |

## Archivos que se pueden editar sin programar
| Archivo | Para qué |
|---|---|
| `config/nichos.json` | Rubros: servicios y horarios sugeridos, saludo, preguntas para agendar, promos sugeridas |
| `config/panel-por-nicho.json` | Panel de cada rubro: título, 4 indicadores, gráfico, colores |
| `config/bot.json` | Cómo habla el bot y sus textos fijos |
