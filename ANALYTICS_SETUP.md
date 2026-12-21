# Guía de Analítica, Cookies v8.6 y Ciclo Cerrado de Leads — NED Web

Tu sitio web (`ned.mobi` / `ned.com.co`, versión de assets **`v=8.6`**) cuenta con un sistema **First-Party + Consent Mode v2** compatible con la **Ley 1581 de 2012 (Colombia)** conectado a tu panel administrativo propio en `ned_back`:

- **Banner y modal de consentimiento real:** GA4, Google Ads, Meta Pixel, Microsoft Clarity y el seguimiento first-party solo se cargan/envían cuando el usuario acepta la categoría correspondiente.
- **Cola pre-consentimiento (`js/analytics.js`):** retiene hasta 20 eventos iniciales (por ejemplo `view_simulador_puntos` o `view_planes`) mientras el usuario decide en el banner; si acepta, los despacha automáticamente; si elige *"Solo esenciales"*, los descarta.
- **Métrica anónima de aceptación (`cookie_consent_choice`):** registra únicamente si el visitante aceptó *Todas*, *Solo esenciales* o *Personalizado* sin guardar `visitor_id`, `session_id` ni UTMs.
- **Recorrido de intención y atribución (`window.getNedLeadContext()`):** captura UTMs, dispositivo, páginas visitadas, hitos (`use_simulador_puntos`, `view_planes`, `download_flyer`, etc.), resumen del simulador, `clarity_session_id` (`_clsk`, solo con analítica) y `gclid`/`fbclid`/`_fbp`/`_fbc` (solo con marketing).
- **Web dinámica (`js/personalization.js` + `styles/cookies.css`):**
  - Personaliza el copy, ejemplo y perfil inicial de `pages/simulador-plan-puntos.html` según `utm_content` / `utm_campaign` (`barberia`, `comidas`, `tienda`).
  - Muestra una barra flotante de retorno en páginas comerciales a visitantes recurrentes que aceptaron analítica, usaron el Simulador o vieron Planes y aún no enviaron lead.
- **Automatización de leads (`cloudflare-worker/worker.js` + `google-apps-script.gs`):**
  - Calcula Lead Score (`0–100`) y tier (`caliente` / `tibio` / `frio`) con geolocalización gratuita (`request.cf`).
  - Envía correo enriquecido a `info@ned.mobi` vía **Resend** (con botones de **WhatsApp**, **Correo** y **Clarity**) + auto-respuesta personalizada al prospecto.
  - Sincroniza en segundo plano hacia **Google Sheets** (`Leads_Web`) y hacia `ned_back` (`POST /api/webhooks/web-lead`).
  - Seguimiento de aperturas del widget de chat con `open_brevo_chat` desde `js/contacto.js`.

---

## 1. IDs Activos en `js/analytics.js`

```js
const NED_ANALYTICS_CONFIG = {
  ga4MeasurementId: "G-L9DY49R3S6",      // Google Analytics 4
  googleAdsId: "AW-18599698449",         // Google Ads
  metaPixelId: "1175119764946971",       // Meta Pixel (Instagram/Facebook Ads)
  clarityProjectId: "zkaimy66uj",        // Microsoft Clarity (mapas de calor)
  tiktokPixelId: "",                     // Opcional futuro
  firstPartyEndpoint: "https://nedback.ned.mobi/api/public/web-analytics/event",
  enableFirstParty: true,
  debug: false,                          // O usa ?ned_debug=1 en la URL
};
```

> **Nota:** `components/footer.js` inyecta `styles/cookies.css?v=8.6`, `js/analytics.js?v=8.6` y `js/personalization.js?v=8.6`. Al desplegar cambios futuros en los archivos HTML/CSS/JS, actualiza `footer.js` y ejecuta `node bump-version.js <version>`.

---

## 2. Cómo probar todo después de publicar (`v=8.6`)

1. **Debug de cookies y eventos:**
   - Abre `https://ned.mobi/pages/simulador-plan-puntos.html?utm_source=instagram&utm_medium=cpc&utm_campaign=prueba_growth&ned_debug=1` en ventana incógnito.
   - Abre la consola (`F12` → *Console*).
   - Verifica que los eventos iniciales queden encolados pre-consentimiento, que al hacer clic en **"Aceptar todas"** se despachen a GA4, Clarity, Meta Pixel y `nedback.ned.mobi` (`HTTP 201`), y que **"Configurar cookies"** en el pie de página permita revocar/editar preferencias.
2. **Personalización dinámica por nicho:**
   - Prueba `?utm_content=reel_barberias` (debe cambiar badge, subtítulo, placeholder y seleccionar perfil *Barberías*).
   - Prueba `?utm_content=reel_restaurantes` (debe adaptar el copy a *Restaurantes y Cafés*).
   - Tras usar el simulador o visitar `planes.html` con cookies aceptadas, regresa a `index.html` o `pages/negocios.html` y confirma que aparece la barra flotante de retorno (sin solaparse con el banner de cookies).
3. **Flujo completo de contacto:**
   - Envía un mensaje de prueba desde `pages/contacto.html`.
   - Verifica la llegada del correo enriquecido a `info@ned.mobi`, la auto-respuesta al correo de prueba, la fila en la pestaña `Leads_Web` de Google Sheets y el lead en el panel administrativo.

---

## 3. Configuración del Cloudflare Worker y Google Sheets

Consulta la guía paso a paso completa en [`cloudflare-worker/README.md`](./cloudflare-worker/README.md):
1. Despliega [`cloudflare-worker/google-apps-script.gs`](./cloudflare-worker/google-apps-script.gs) en **Extensiones → Apps Script** de tu Google Sheet y guarda `SHEETS_WEBHOOK_SECRET` en Propiedades de secuencia de comandos.
2. Configura los secretos cifrados (`RESEND_API_KEY`, `NED_BACK_WEBHOOK_SECRET`, `GOOGLE_SHEETS_WEBHOOK_URL`, `GOOGLE_SHEETS_SECRET`) en Cloudflare Worker y sus equivalentes en el `.env` de `ned_back` (`WEB_GROWTH_*`). *(Nunca escribas API keys ni secretos en este repositorio).*

---

## 4. Eventos Clave y Audiencias en GA4 / Meta Ads

- **En GA4 (`G-L9DY49R3S6`):** marca como eventos clave `generate_lead`, `use_simulador_puntos`, `click_download_app` y `download_flyer`. Impórtalos luego en Google Ads (`AW-18599698449`).
- **Audiencias recomendadas:**
  - *Negocios de alta intención sin contacto:* `view_planes` o `view_segment_negocios` o `use_simulador_puntos`, excluyendo `generate_lead`.
  - *Interesados en POS / Multisede:* `view_integracion_pos`.
- **En Meta Ads (`1175119764946971`):** crea público personalizado de remarketing en Colombia (30 días: `ViewContent` o `UseSimuladorPuntos`, excluyendo `Lead`) y, al acumular 50–100 conversiones, un Lookalike 1%–3%.
- **Meta CAPI (opcional al escalar):** configura `META_CAPI_ACCESS_TOKEN` en `ned_back` para enviar `CompleteRegistration` server-side cuando marques un lead como `activado` en el panel (solo si `consent_marketing = true`).

---

## 5. Panel de Decisiones de Ciclo Cerrado y Automatizaciones

- **Panel principal (en vivo):** **`https://nedback.ned.mobi/panel/analitica-web`**
  - Cruza eventos first-party, **Bandeja de Leads** (con Score, WhatsApp, Clarity ID y vinculación a comercios reales de NED), **Inversión en Pauta** (manual o sincronizada desde Google Sheets `Inversion_Campanas`), **CPL**, **CAC real**, embudo de 5 pasos, ciudades, dispositivos y semáforo por campaña (`Escalar` / `Vigilar` / `Pausar`).
- **Automatizaciones diarias y semanales (Resend + Laravel Scheduler):**
  - `01:45` diario: consolidación diaria (`web-analytics:aggregate-daily --purge-days=90`).
  - `09:05` diario: alerta automática de leads calientes `>24 h` sin atender o fricción web hacia Clarity (`web-growth:daily-alerts`).
  - Lunes `08:00`: digest ejecutivo semanal comparado contra la semana anterior con sincronización previa de Google Sheets (`web-growth:weekly-digest --sync-sheets`).
- **Complemento opcional:** puedes seguir conectando GA4 (`G-L9DY49R3S6`) a Looker Studio si deseas vistas externas adicionales o compartir reportes de tráfico sin acceso al panel.
