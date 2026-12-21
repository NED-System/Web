# Cloudflare Worker para NED Contacto, Lead Scoring, Resend y Google Sheets

Este Worker recibe el formulario de contacto de `ned.mobi` / `ned.com.co`, calcula el **Lead Score (0–100)** con geolocalización de Cloudflare (`request.cf`), envía correos enriquecidos + auto-respuesta con **Resend**, y sincroniza en segundo plano hacia **Google Sheets** (Apps Script Web App) y tu panel **Laravel (`ned_back`)**.

---

## 1. Configurar Google Sheets (5 minutos, gratis)

1. Crea un archivo nuevo en Google Sheets (ej. `NED Growth - Leads e Inversión`).
2. Abre **Extensiones → Apps Script**.
3. Borra el contenido por defecto y pega todo el archivo [`google-apps-script.gs`](./google-apps-script.gs).
4. Ve a **Configuración del proyecto** (ícono de engranaje) → **Propiedades de secuencia de comandos** → agrega:
   - Nombre: `SHEETS_WEBHOOK_SECRET`
   - Valor: una clave aleatoria larga (ej. generada con `openssl rand -hex 24`).
5. Haz clic en **Implementar → Nueva implementación**:
   - Tipo: **Aplicación web**
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
6. Copia la URL terminada en `/exec`. Al recibir el primer lead o consulta GET, el script creará automáticamente las pestañas `Leads_Web` e `Inversion_Campanas`.

---

## 2. Variables y secretos del Worker

### Variables públicas (ya incluidas en `wrangler.toml`)
- `DESTINATION_EMAIL`: `info@ned.mobi`
- `SENDER_EMAIL`: `NED Contacto <contacto@ned.mobi>`
- `CLARITY_PROJECT_ID`: `zkaimy66uj`
- `NED_BACK_LEAD_WEBHOOK_URL`: `https://nedback.ned.mobi/api/webhooks/web-lead`
- `ENABLE_AUTOREPLY`: `true` (pon `false` si deseas desactivar la auto-respuesta al prospecto)

### Secretos cifrados (configurar en Cloudflare Dashboard o con Wrangler)
```bash
cd cloudflare-worker
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put NED_BACK_WEBHOOK_SECRET
npx wrangler secret put GOOGLE_SHEETS_WEBHOOK_URL
npx wrangler secret put GOOGLE_SHEETS_SECRET
```

En `ned_back` (`.env` de producción), configura exactamente los mismos valores en:
- `RESEND_API_KEY`
- `WEB_GROWTH_WEBHOOK_SECRET` (= `NED_BACK_WEBHOOK_SECRET`)
- `WEB_GROWTH_SHEETS_WEBHOOK_URL` (= `GOOGLE_SHEETS_WEBHOOK_URL`)
- `WEB_GROWTH_SHEETS_SECRET` (= `GOOGLE_SHEETS_SECRET`)

---

## 3. Desplegar el Worker

### Opción A: Cloudflare Dashboard
1. Ve a **Workers & Pages → Workers → ned-contact-worker → Edit code**.
2. Pega el contenido de `worker.js` y haz clic en **Deploy**.
3. Configura las variables y secretos en **Settings → Variables and Secrets**.

### Opción B: Wrangler CLI
```bash
cd cloudflare-worker
npx wrangler login
npx wrangler deploy
```

La URL del Worker debe coincidir con `WORKER_ENDPOINT` en `../js/contacto.js`.
