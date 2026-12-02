# Cómo instalar AXOM IA

**No necesitás saber programar ni usar la terminal.** Todo se hace desde el navegador, apretando botones y copiando y pegando claves.

- **Tiempo total:** unos 40 minutos, y se hace **una sola vez**. Después, sumar un cliente nuevo lleva 1 minuto.
- **Costo:** $0. Todos los servicios son gratis.
- **Recomendación:** hacelo desde una computadora (para tus clientes alcanza con el celular).

> **Si algo sale mal**, no te preocupes. Al final de la instalación hay un botón **"Probar que todo funciona"**. Te dice en **verde** si está todo bien o en **rojo** qué falta y dónde conseguirlo.

---

## Antes de empezar: las cuentas que vas a necesitar

Todas son gratis. Si podés, usá el mismo Gmail en todas.

| Cuenta | Para qué sirve |
|---|---|
| **GitHub** | Guarda los archivos de AXOM |
| **Vercel** | Publica AXOM en internet (tu link) |
| **Supabase** | Guarda los datos (se crea sola dentro de Vercel) |
| **Groq** | La inteligencia artificial que responde |
| **Facebook / Meta** | Conectar WhatsApp de forma oficial |

---

## Paso 1 · Guardar AXOM en tu GitHub

1. Entrá a **https://github.com/signup** y creá tu cuenta (email, contraseña y nombre de usuario).
2. Elegí una de estas dos opciones:

**Opción A (la más fácil): lo hago yo.**
Avisame en el chat con este mensaje: *"Ya tengo GitHub, mi usuario es ____"*. Te guío para darme permiso y subo todo por vos.

**Opción B: lo subís vos arrastrando.**
1. Descomprimí `axom-ia.zip` en tu computadora (clic derecho → "Extraer todo").
2. Entrá a **https://github.com/new**.
   - Vas a ver un formulario. En **"Repository name"** escribí `axom-ia`.
   - Marcá **"Private"** (privado).
   - Abajo de todo, tocá el botón verde **"Create repository"**.
3. En la página siguiente buscá el link azul **"uploading an existing file"** y tocalo.
4. Abrí la carpeta `axom-ia` que descomprimiste. Seleccioná **todo lo que hay adentro** (Ctrl + A) y arrastralo a la página de GitHub.
5. Esperá a que termine de subir y tocá el botón verde **"Commit changes"**.

---

## Paso 2 · Publicar AXOM en internet (Vercel)

1. Entrá a **https://vercel.com/signup**.
   - Elegí **"Hobby"** (el gratis) y escribí tu nombre.
   - Tocá **"Continue with GitHub"** y aceptá. Así Vercel puede ver tu carpeta `axom-ia`.
2. Entrá a **https://vercel.com/new**.
   - Vas a ver una lista con tus carpetas de GitHub. Al lado de **axom-ia** tocá **"Import"**.
3. Antes de publicar, en la misma pantalla:
   - Abrí la sección **"Environment Variables"**.
   - En **"Key"** escribí `ADMIN_EMAIL`.
   - En **"Value"** escribí **tu email**. Con ese vas a entrar como administrador.
4. Tocá **"Deploy"** y esperá 1 o 2 minutos. Vas a ver papelitos de colores y la palabra **"Congratulations!"**.
5. Tocá **"Continue to Dashboard"**.

### Conectar la base de datos (Supabase), sin salir de Vercel
1. Arriba, tocá la pestaña **"Storage"**.
2. Tocá **"Create Database"** (o **"Browse Marketplace"**) y elegí **Supabase**.
3. Tocá **"Continue"** / **"Create"**:
   - **Región:** elegí **São Paulo**, que es la más cercana a Argentina.
   - **Plan:** el gratis (**Free**).
   - Si te pide crear una cuenta de Supabase, aceptá. Lo hace solo.
4. Cuando termine, tocá **"Connect Project"** y elegí **axom-ia**.
5. Volvé a la pestaña **"Deployments"**. En la primera fila, tocá los **tres puntitos (⋯)** → **"Redeploy"** → **"Redeploy"**.

Tu link va a ser parecido a `https://axom-ia.vercel.app`. Lo ves arriba, en **"Domains"**. **Anotalo.**

---

## Paso 3 · Abrir AXOM por primera vez

1. Abrí tu link (por ejemplo, `https://axom-ia.vercel.app`).
2. Vas a ver la pantalla **"Instalación de AXOM IA"**. **La base de datos se prepara sola**: esperá unos segundos.
3. Aparece el recuadro **"Creá tu usuario de administrador"**:
   - **Tu email:** el mismo que pusiste en `ADMIN_EMAIL`.
   - **Elegí una contraseña:** mínimo 8 caracteres. **Anotala.**
   - Tocá **"Crear usuario"**.
4. Listo: entrás a tu panel de **Administración**, en la sección **"Ajustes"**.

> Si aparece en rojo "Te falta conectar la base de datos", te salteaste el apartado **"Conectar la base de datos"** del Paso 2. Hacelo y tocá **"Redeploy"**.

---

## Paso 4 · La inteligencia artificial (Groq)

1. Entrá a **https://console.groq.com/keys** e iniciá sesión con Google.
2. Tocá **"Create API Key"**. En el nombre poné `axom` y tocá **"Submit"**.
3. Aparece una clave larga que empieza con `gsk_`. Tocá el botón de **copiar**.
   > Solo se muestra una vez. Si la perdés, creá otra.
4. Volvé a AXOM → **Ajustes** → pegala en **"Clave de la IA (Groq)"** → **"Guardar"**.

Ya podés probar el bot sin WhatsApp: en Administración tocá **"Probar el bot"** y escribile como si fueras un cliente.

---

## Paso 5 · Conectar WhatsApp (oficial de Meta)

Es la parte más larga, pero se hace una sola vez. Usamos **WhatsApp oficial**, así que no te bloquean el número.

### 5.1 · Crear la app de WhatsApp
1. Entrá a **https://developers.facebook.com** con tu Facebook.
   - Arriba a la derecha tocá **"Comenzar"** y seguí los pasos (te pide confirmar tu celular).
2. Tocá **"Mis apps"** → **"Crear app"**.
   - **Caso de uso:** "Conectarte con clientes a través de WhatsApp" (o "Otro" → "Negocios").
   - **Nombre de la app:** `AXOM IA`.
   - Si te pide un **"portfolio comercial"**, creá uno con el nombre de tu emprendimiento.
3. En el menú de la izquierda: **WhatsApp** → **"Configuración de la API"**.
   - Vas a ver un **número de prueba** que te regala Meta.
   - En **"Para"**, agregá tu celular y confirmalo con el código que te llega.

### 5.2 · La clave que no vence (token)
1. Entrá a **https://business.facebook.com/settings/system-users**.
2. Tocá **"Agregar"**.
   - **Nombre:** `axom-bot`.
   - **Rol:** **Administrador**.
3. Tocá el usuario que creaste → **"Asignar activos"**:
   - **Apps** → `AXOM IA` → activá **"Control total"**.
   - **Cuentas de WhatsApp** → la tuya → **"Control total"**.
   - Guardá.
4. Tocá **"Generar token"**:
   - **App:** `AXOM IA`.
   - **Vencimiento:** **"Nunca"**.
   - **Permisos:** marcá `whatsapp_business_messaging` y `whatsapp_business_management`.
   - Tocá **"Generar"**.
5. Copiá el token (empieza con `EAA`). Volvé a AXOM → **Ajustes** → pegalo en **"Clave de WhatsApp"** → **"Guardar"**.

### 5.3 · La clave secreta de la app
1. En developers.facebook.com → tu app → **"Configuración de la app"** → **"Básica"**.
2. Buscá **"Clave secreta de la app"** → **"Mostrar"** → copiala.
3. En AXOM → **Ajustes** → pegala en **"Clave secreta de la app"** → **"Guardar"**.

### 5.4 · Avisarle a WhatsApp dónde está tu bot
1. En AXOM → **Ajustes**, bajá hasta **"Datos para conectar WhatsApp en Meta"**. Ahí ves 2 datos, cada uno con su botón **"Copiar"**.
2. En developers.facebook.com → tu app → **WhatsApp** → **"Configuración"** → **Webhook** → **"Editar"**:
   - **URL de devolución de llamada:** pegá el primer dato.
   - **Token de verificación:** pegá el segundo dato.
   - Tocá **"Verificar y guardar"**.
3. Abajo, en **"Campos del webhook"**, buscá **messages** y tocá **"Suscribirte"**.

### 5.5 · El número para "Olvidé mi contraseña"
En AXOM → **Ajustes** → **"Número de WhatsApp para recuperar contraseñas"**, poné el número del bot (al principio, el de prueba de Meta) y tocá **"Guardar"**.

---

## Paso 6 · Dar de alta a tu primer cliente

1. En AXOM → **"Mis clientes"** → **"Agregar cliente"**.
2. Completá:
   - **Nombre del negocio** (ej.: *Barbería Don Pepe*).
   - **Rubro:** tocá uno de los botones.
   - **Email del dueño.**
   - **WhatsApp del dueño** (ej.: *11 2345 6789*).
3. Tocá **"Guardar cliente"**.
4. Aparece el mensaje con el link, el email y la contraseña. Tocá **"Enviar acceso por WhatsApp"**: se abre tu WhatsApp con el mensaje listo. Tocá **enviar**.
5. En la tarjeta del cliente, tocá **"Conectar WhatsApp"**:
   - **Identificador del número de teléfono:** lo copiás de Meta → WhatsApp → "Configuración de la API".
   - **Número de WhatsApp del bot:** el número al que le escriben los clientes.
   - Tocá **"Guardar"**.

---

## Paso 7 · Probar que todo funciona

En AXOM → **"Estado del sistema"** → **"Probar que todo funciona"**.

- **Verde, "Todo OK":** ¡terminaste! Mandale "Hola" al número del bot desde tu celular.
- **Rojo:** cada renglón en rojo te dice qué falta y tiene un botón que te lleva a conseguirlo.

---

## Qué hace tu cliente (el dueño del negocio)

No instala nada y no crea cuentas:

1. Recibe tu WhatsApp con el link. Lo toca.
2. Pone su email y su contraseña → **Entrar**.
3. La primera vez completa **"Datos del negocio"** en 3 pasos. Todo viene cargado según su rubro y lleva menos de 3 minutos:
   - **Información del negocio:** nombre y dirección.
   - **Servicios y precios:** ya vienen cargados; solo corrige los precios.
   - **Horarios:** toca los días y elige las horas.
   - Si no tiene tiempo, toca **"Lo cargo después"**. Su panel (y su bot, si le escribe) le recuerdan: *"Te falta cargar tus precios para que tu bot venda bien"*. Mientras tanto, **el bot nunca inventa precios**: responde que el dueño lo confirma.
4. Ve su panel con botones grandes:
   - **Ver mis turnos**
   - **Ver mis ventas**
   - **Ver mis mensajes**
   - **Mi negocio**
5. Toca **"Instalar en mi celular"** y le queda el ícono de AXOM como una app, sin Play Store.
6. Si se olvida la contraseña, toca **"Olvidé mi contraseña"** → **"Recibir link por WhatsApp"** y elige una nueva solo. Si no puede, vos tocás **"Nueva contraseña"** en su tarjeta y se la mandás por WhatsApp.

Cada dueño ve **solo su negocio**. Nadie puede ver los datos de otro.

---

## Cosas que conviene saber

- **¿Es gratis de verdad?**
  - Sí. Meta no cobra por **responder** a un cliente que te escribió, y eso es lo único que hace el bot.
  - Meta solo cobra los mensajes que el negocio manda primero (promos o recordatorios masivos), y AXOM no manda ninguno.
  - Puede que Meta te pida cargar una tarjeta al agregar un número real.
- **Número real (para clientes de verdad):**
  - En Meta → WhatsApp → "Configuración de la API" → **"Agregar número de teléfono"**.
  - Ese número **no puede estar usándose en la app de WhatsApp** del celular: usá un chip nuevo.
  - Antes, en "Configuración de la app → Básica", poné como **política de privacidad** `TU-LINK/privacidad` y pasá la app a modo **"Publicada"**.
- **Supabase gratis** pausa la base de datos si nadie la usa durante una semana. Con el bot recibiendo mensajes no pasa. Si pasa, entrás a supabase.com y tocás **"Restore"**.

## Para más adelante (opcional)

**Agregar un rubro nuevo o cambiar cómo habla el bot**, sin programar:
1. En github.com → tu carpeta `axom-ia` → carpeta `config` → abrí el archivo:
   - `nichos.json`: rubros, servicios sugeridos y horarios sugeridos.
   - `panel-por-nicho.json`: qué muestra el panel de cada rubro.
   - `bot.json`: cómo habla el bot.
2. Tocá el **lápiz** (Edit), copiá un bloque de otro rubro, cambiale los textos y tocá **"Commit changes"**.
3. Vercel lo publica solo en 1 minuto.
4. Si algo se rompe, casi siempre es una **coma** de más o de menos. Pegá el contenido en **https://jsonlint.com** y te dice en qué línea está el error.
