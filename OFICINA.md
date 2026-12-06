# LA OFICINA · 7 agentes de IA vendiendo todo el día

**LA OFICINA** es una sola página viva (`/tienda`) donde ves, en el momento, todo lo que hacen tus 7 agentes.
**El CRM** (`/crm`) es lo mismo pero pensado para el celular: clientes nuevos, ventas nuevas y carritos recuperados.

No hay cronograma ni horarios. Los agentes trabajan en bucle:
**Buscar → Crear → Publicar → Medir → Mejorar → Repetir.**

---

## Los 7 agentes

| Agente | Qué hace sin parar |
|---|---|
| **JEFE / CEO** | Mira qué vende y qué no, y mueve a cada agente adonde más se vende. Cuando aparece un ganador, pone a todos detrás de él. |
| **INVESTIGADOR** | Busca productos nuevos todo el tiempo. Les pone puntaje y calcula la ganancia. Si uno sirve, lo manda a subir **en el momento**. Si la lista se llena, descarta la peor idea y sigue buscando. |
| **GERENTE DE TIENDA** | Trabaja dentro de Shopify: sube productos con título y descripción pensados para vender y para Google, pone precio con oferta (precio tachado), mejora lo que no vende y saca lo que no funciona. |
| **VENDEDOR DE CONTENIDO** | Escribe un video tras otro (gancho viral, guion escena por escena, texto y hashtags). Si un video pega, hace **3 parecidos al instante**. Si no funciona, lo descarta y hace otro. |
| **VENDEDOR DE CHAT** | Contesta por WhatsApp **al instante**, responde las dudas que frenan la compra y cierra la venta. Sale a buscar los carritos abandonados apenas se abandonan (a los 15 minutos). |
| **ATENCIÓN** | Resuelve reclamos, consultas de envío y devoluciones, en tono argentino. Lo que no puede resolver solo te lo deja marcado en rojo. |
| **FINANCIERO** | Controla la plata. Si un producto pierde plata, lo manda a cortar. Si uno gana, le avisa al Jefe para ponerle más fuerza. |

### Cómo trabajan "todo el día"
- **Lo que llega se atiende al instante.** Shopify y WhatsApp avisan en el momento cada venta, carrito, cliente y mensaje. Los agentes reaccionan ahí mismo.
- **Cada agente busca su próxima tarea solo.** En cada vuelta, cada uno hace lo más importante que tiene en ese momento. Si queda trabajo, arranca otra vuelta enseguida.
- **Nunca se queda quieto.** Dentro de tu base de datos gratis (Supabase) queda prendido un "despertador" que empuja a la oficina cada minuto. Así sigue trabajando aunque tengas la PC apagada. No es un cronograma de tareas: solo vuelve a arrancar el bucle si se frenó.
- **Tus aprobaciones no frenan a nadie.** Si dejás algo sin aprobar, queda en "Para aprobar" y los agentes siguen con todo lo demás.
- **Modo 100% automático** (lo activás en Conexiones): los agentes publican y cortan productos sin esperar tu OK.

### Cuándo deciden (no son horarios: es lo mínimo que tienen que ver para decidir)
| Situación | Qué hacen |
|---|---|
| Un carrito queda 15 min sin pagar | El Vendedor de chat sale a buscarlo |
| Un producto pasa 12 h sin ventas | El Gerente le cambia título, precio y oferta |
| Sigue sin vender después de 2 cambios (48 h) | Lo corta |
| Un producto pierde plata | El Financiero lo corta al instante |
| Un producto vende 3 o más en 24 h | Es ganador: todos los agentes se enfocan en él |
| Un video pasa las 10.000 vistas o trae una venta | Pegó: se hacen 3 parecidos |
| Un video tiene menos de 1.000 vistas a las 24 h | Se descarta y se hace otro |

Estos números se cambian en `lib/tienda/agentes.js` (arriba de todo, en `MEDIR`).

---

## Ponerla en marcha (una sola vez, unos 20 minutos)

> Necesitás que AXOM ya esté instalado (ver [INSTALAR.md](INSTALAR.md)). Si las tablas nuevas no existen, LA OFICINA las crea sola la primera vez que la abrís.

### Paso 1 · Abrir LA OFICINA
Entrá a **Administración** y tocá **"LA OFICINA (tienda)"**. También podés escribir directamente `tu-link.vercel.app/tienda`.

### Paso 2 · Conectar Shopify (gratis desde el Dev Dashboard)
1. Entrá a **https://dev.shopify.com** con la misma cuenta de tu tienda y tocá **"Create app"**. Nombre: `AXOM Oficina`.
2. En **Access / Scopes** marcá estos permisos: `read_products`, `write_products`, `read_orders`, `read_customers`, `read_checkouts` y `write_publications`.
3. Tocá **"Release"** y después **"Install"** en tu tienda.
4. En **Settings** copiá el **Client ID** y el **Client secret**.
5. En LA OFICINA → **Conexiones**, pegá el link de tu tienda (`tutienda.myshopify.com`), el Client ID y el Client secret. Tocá **Guardar**.
   Desde ese momento Shopify avisa al instante cada venta, carrito y cliente.

### Paso 3 · WhatsApp de la tienda (para el Vendedor de chat y Atención)
1. En **https://developers.facebook.com/apps** → tu app → **WhatsApp → API Setup**, copiá el **Phone number ID** del número de la tienda.
2. Pegalo en **Conexiones → "WhatsApp de la tienda · Phone number ID"**. El webhook es el mismo que ya configuraste para AXOM.

### Paso 4 · Decile qué vendés
En Conexiones completá el **Nombre de la tienda** y **¿Qué vende?**. El Investigador busca productos de ese rubro.

### Paso 5 · ENCENDER
Tocá **"▶ ENCENDER LA OFICINA"**. Si arriba dice *"El despertador quedó prendido en Supabase"*, ya está: trabaja sola todo el día.

**Si dice que no pudo prender el despertador:** entrá gratis a **https://cron-job.org**, creá un "cronjob" que llame cada 1 minuto a `https://tu-link.vercel.app/api/tienda/motor` con el encabezado `x-motor` y el valor que está en Supabase → tabla `ajustes` → `motor_secreto`.

### Paso 6 · El CRM en el celular
Abrí `tu-link.vercel.app/crm` en el celular. Después, en el menú del navegador, tocá **"Agregar a la pantalla de inicio"**. Queda como una app y se actualiza sola.

### Paso 7 (opcional) · Copia en vivo en Notion
1. Entrá a **https://www.notion.so/profile/integrations**, tocá **"New integration"** (tipo *Internal*) y copiá el token (`ntn_…`).
2. Creá una página en Notion llamada **LA OFICINA**. Arriba a la derecha tocá **⋯ → Connections** y agregá tu integración.
3. Pegá el token y el link de la página en **Conexiones**. Cada 2 minutos la página se reescribe sola con el panel en vivo, los productos, el contenido, los clientes, la plata y lo que tenés para aprobar.

---

## Lo que tenés que saber (sin vueltas)
- **Costo $0:** Vercel, Supabase, Groq (la IA), WhatsApp (respondiendo dentro de las 24 h), Notion y cron-job.org son gratis. **Shopify no es gratis:** tiene una prueba y después un plan mensual. Es lo único pago, porque tu tienda vive ahí.
- **Videos:** el agente escribe el video completo (gancho, guion escena por escena, texto y hashtags). Para publicar en TikTok o Instagram en forma automática hace falta una cuenta aprobada en sus programas para desarrolladores o una herramienta paga. Por eso, con el plan gratis lo grabás vos o alguien de tu equipo. Después tocás **"Ya lo publiqué"** y cargás las vistas desde el celular, y el agente decide si hace 3 parecidos o lo descarta.
- **Carritos abandonados por WhatsApp:** WhatsApp solo deja escribir gratis a quien te escribió en las últimas 24 h. A los demás les llega el **mail automático gratis de Shopify** (activalo en Shopify → Marketing → Automatizaciones → "Carrito abandonado"). Si después escriben, el Vendedor de chat cierra la venta.
- **Límite gratis de la IA (Groq):** para las tareas del bucle se usa un modelo chico, que permite muchos pedidos por día. Para el chat con clientes se usa el modelo grande. Si se llega al límite del día, el agente lo muestra en LA OFICINA, sigue con lo demás y vuelve a intentar.
- **Costos de los productos:** el Investigador estima el costo de cada producto. Cuando consigas el proveedor real, cargá el costo en Shopify (en el producto, campo "Costo por artículo"): el Financiero usa ese número.
- **No hay garantía de vender en 24 h.** El sistema trabaja sin parar para que eso pase lo antes posible, pero las ventas dependen del producto, del precio y del tráfico que traigan los videos.

## Dónde está cada cosa (para un programador)
| Archivo | Qué es |
|---|---|
| `lib/tienda/agentes.js` | Los 7 agentes (un "ciclo" cada uno) y los umbrales de `MEDIR` |
| `lib/tienda/motor.js` | El bucle: vueltas, candado para que no corran dos a la vez, despertador (pg_cron) |
| `lib/tienda/chat.js` | Vendedor de chat + Atención por WhatsApp |
| `lib/tienda/shopify.js` | API de Shopify (client credentials) y avisos al instante |
| `lib/tienda/entradas.js` | Ventas, carritos y clientes que llegan desde Shopify |
| `lib/tienda/notion.js` | Copia en vivo en Notion |
| `app/tienda/page.jsx` · `app/crm/page.jsx` | LA OFICINA (PC) y el CRM (celular) |
| `app/api/tienda/*` | Motor, avisos de Shopify y acciones de la oficina |
