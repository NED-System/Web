/**
 * Cloudflare Worker: NED Contact Form & Lead Intelligence Handler
 *
 * Funciones:
 * 1. Protege el formulario con validaciones + honeypot y sanitiza todo el HTML.
 * 2. Enriquece cada lead con geolocalización gratuita de Cloudflare (request.cf),
 *    Lead Score (0–100) y tier (caliente / tibio / frio) respetando consentimiento.
 * 3. Envía correo prioritario a info@ned.mobi vía Resend con botones de WhatsApp,
 *    Respuesta y Microsoft Clarity.
 * 4. Envía auto-respuesta personalizada al prospecto (best-effort, misma API Key Resend).
 * 5. Registra el lead en Google Sheets (Apps Script Web App) y en ned_back
 *    (/api/webhooks/web-lead) en segundo plano vía ctx.waitUntil.
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept",
};

const PAID_MEDIUMS = new Set(["cpc", "paid", "ads", "paidsocial", "paid_social"]);

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanString(value, maxLength = 255) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

function cleanStringArray(value, maxItems = 20, maxItemLen = 160) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const cleaned = item.trim().slice(0, maxItemLen);
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function calculateLeadScore(leadData) {
  let score = 0;
  const reasons = [];

  const motivo = String(leadData.motivo || "").trim().toLowerCase();
  if (motivo.includes("enterprise") || motivo.includes("multisede")) {
    score += 35;
    reasons.push("Motivo Enterprise / Multisede (+35)");
  } else if (motivo.includes("pos")) {
    score += 30;
    reasons.push("Motivo Integración POS (+30)");
  } else if (motivo.includes("plan") || motivo.includes("precio")) {
    score += 20;
    reasons.push("Consulta sobre Planes / Precios (+20)");
  }

  const milestones = cleanStringArray(leadData.milestones, 20, 64).map((m) =>
    m.toLowerCase()
  );
  if (milestones.includes("use_simulador_puntos")) {
    score += 30;
    reasons.push("Usó el Simulador Plan de Puntos (+30)");
  }
  if (milestones.includes("view_planes")) {
    score += 15;
    reasons.push("Visitó Planes (+15)");
  }
  if (milestones.includes("view_integracion_pos")) {
    score += 15;
    reasons.push("Visitó Integración POS (+15)");
  }
  if (milestones.includes("download_flyer")) {
    score += 10;
    reasons.push("Descargó Flyer (+10)");
  }

  const phoneDigits = String(leadData.telefono || "").replace(/\D+/g, "");
  if (phoneDigits.length >= 7) {
    score += 15;
    reasons.push("Dejó teléfono / WhatsApp (+15)");
  }

  const utmMedium = String(leadData.utm_medium || "").trim().toLowerCase();
  const hasPaidClick = Boolean(leadData.gclid || leadData.fbclid);
  if (PAID_MEDIUMS.has(utmMedium) || hasPaidClick) {
    score += 10;
    reasons.push("Atribución de campaña pagada (+10)");
  }

  score = Math.min(100, score);
  const tier = score >= 60 ? "caliente" : score >= 30 ? "tibio" : "frio";

  return { score, tier, reasons };
}

export function buildWhatsAppUrl(telefono, nombre, motivo) {
  let digits = String(telefono || "").replace(/\D+/g, "");
  if (digits.length < 7) return "";
  if (digits.length === 10 && digits.startsWith("3")) {
    digits = `57${digits}`;
  }
  const text = `Hola ${nombre || ""}, recibimos tu consulta en NED sobre "${motivo || "NED"}". ¿Cómo te podemos ayudar?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildClarityUrl(projectId, claritySessionId, landingPage) {
  const safeProject = cleanString(projectId || "zkaimy66uj", 64) || "zkaimy66uj";
  const base = `https://clarity.microsoft.com/projects/view/${encodeURIComponent(safeProject)}/impressions?date=Last%203%20days`;
  // Mantiene parámetros limpios compatibles con Clarity; el Session ID y landing
  // se muestran aparte en la tarjeta para filtrar rápidamente.
  void claritySessionId;
  void landingPage;
  return base;
}

function generateUuid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `lead_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function fetchWithTimeout(url, options, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function buildAdminEmailHtml(lead, scoring, clarityUrl, whatsAppUrl, fechaHora) {
  const tierConfig =
    scoring.tier === "caliente"
      ? { label: "LEAD CALIENTE", bg: "#dc2626", border: "#dc2626" }
      : scoring.tier === "tibio"
      ? { label: "LEAD TIBIO", bg: "#d97706", border: "#d97706" }
      : { label: "CONTACTO WEB", bg: "#475569", border: "#c4227d" };

  const locationLabel = [lead.city, lead.region, lead.country_code]
    .filter(Boolean)
    .join(", ");
  const utmSummary = [lead.utm_source, lead.utm_medium, lead.utm_campaign]
    .filter(Boolean)
    .join(" / ");
  const milestonesText = lead.milestones.length
    ? lead.milestones.join(", ")
    : "Sin hitos registrados";
  const pagesText = lead.pages_visited.length
    ? lead.pages_visited.join(" → ")
    : "No disponible";
  const simulatorText = lead.simulator_summary
    ? `${lead.simulator_summary.business_type || "general"} · ${lead.simulator_summary.method || "servilleta"} · ${lead.simulator_summary.is_viable ? "Viable" : "Ajustar"}`
    : "No usado";
  const reasonsHtml = scoring.reasons.length
    ? `<ul style="margin: 8px 0 0; padding-left: 18px; color: #334155; font-size: 13px;">${scoring.reasons
        .map((r) => `<li>${escapeHtml(r)}</li>`)
        .join("")}</ul>`
    : `<p style="margin: 8px 0 0; color: #64748b; font-size: 13px;">Sin señales adicionales de intención.</p>`;

  const waBtn = whatsAppUrl
    ? `<a href="${escapeHtml(whatsAppUrl)}" class="action-btn" style="background-color:#16a34a;">Abrir WhatsApp</a>`
    : "";
  const clarityBtn = `<a href="${escapeHtml(clarityUrl)}" class="action-btn" style="background-color:#2563eb;">Ver Clarity</a>`;

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; margin: 0; padding: 24px; }
    .container { max-width: 640px; margin: 0 auto; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); }
    .header { background: linear-gradient(135deg, #2b2d42 0%, #1e293b 100%); padding: 28px; text-align: center; border-bottom: 4px solid ${tierConfig.border}; }
    .header h1 { color: #ffffff; margin: 0; font-size: 22px; font-weight: 800; }
    .badge { display: inline-block; background-color: ${tierConfig.bg}; color: #ffffff; font-size: 12px; font-weight: 700; padding: 5px 12px; border-radius: 999px; text-transform: uppercase; margin: 10px 4px 0; letter-spacing: 0.5px; }
    .badge-motivo { background-color: #c4227d; }
    .content { padding: 26px 28px; }
    .score-box { background: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid ${tierConfig.bg}; border-radius: 8px; padding: 14px 16px; margin-bottom: 20px; }
    .data-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .data-table td { padding: 9px 12px; border-bottom: 1px solid #f1f5f9; font-size: 13.5px; vertical-align: top; }
    .data-table td.label { font-weight: 700; color: #64748b; width: 34%; background-color: #f8fafc; }
    .data-table td.value { color: #0f172a; font-weight: 500; }
    .message-box { background-color: #f8fafc; border-left: 4px solid #c4227d; border-radius: 4px; padding: 16px 18px; font-size: 14.5px; line-height: 1.6; color: #334155; white-space: pre-wrap; margin-bottom: 20px; }
    .actions { text-align: center; margin-top: 14px; }
    .action-btn { display: inline-block; background-color: #c4227d; color: #ffffff !important; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-weight: 700; font-size: 13.5px; margin: 4px; }
    .footer { text-align: center; padding: 18px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Nuevo Lead Web NED</h1>
      <div>
        <span class="badge">${escapeHtml(tierConfig.label)} · ${scoring.score}/100</span>
        <span class="badge badge-motivo">${escapeHtml(lead.motivo)}</span>
      </div>
    </div>
    <div class="content">
      <div class="score-box">
        <strong style="font-size:14px;color:#0f172a;">Score de intención: ${scoring.score}/100 (${escapeHtml(scoring.tier)})</strong>
        ${reasonsHtml}
      </div>

      <table class="data-table">
        <tr><td class="label">Remitente</td><td class="value"><strong>${escapeHtml(lead.nombre)}</strong></td></tr>
        <tr><td class="label">Correo</td><td class="value"><a href="mailto:${escapeHtml(lead.email)}" style="color:#c4227d;">${escapeHtml(lead.email)}</a></td></tr>
        <tr><td class="label">Teléfono / WhatsApp</td><td class="value">${lead.telefono ? escapeHtml(lead.telefono) : "<em>No proporcionado</em>"}</td></tr>
        <tr><td class="label">Ubicación aprox.</td><td class="value">${locationLabel ? escapeHtml(locationLabel) : "<em>Desconocida</em>"}</td></tr>
        <tr><td class="label">Dispositivo</td><td class="value">${lead.device_type ? escapeHtml(lead.device_type) : "<em>Desconocido</em>"}</td></tr>
        <tr><td class="label">Campaña (UTM)</td><td class="value">${utmSummary ? escapeHtml(utmSummary) : "<em>Directo / Orgánico</em>"}${lead.utm_content ? `<br><small style="color:#64748b;">Contenido: ${escapeHtml(lead.utm_content)}</small>` : ""}</td></tr>
        <tr><td class="label">Hitos en la web</td><td class="value">${escapeHtml(milestonesText)}</td></tr>
        <tr><td class="label">Simulador</td><td class="value">${escapeHtml(simulatorText)}</td></tr>
        <tr><td class="label">Páginas visitadas</td><td class="value">${escapeHtml(pagesText)}</td></tr>
        <tr><td class="label">Clarity Session ID</td><td class="value">${lead.clarity_session_id ? `<code>${escapeHtml(lead.clarity_session_id)}</code>` : "<em>Sin consentimiento o no disponible</em>"}</td></tr>
        <tr><td class="label">Consentimiento</td><td class="value">Analítica: ${lead.consent_analytics ? "Sí" : "No"} · Marketing: ${lead.consent_marketing ? "Sí" : "No"}</td></tr>
        <tr><td class="label">Lead ID / Fecha</td><td class="value"><code>${escapeHtml(lead.external_id)}</code><br>${escapeHtml(fechaHora)}</td></tr>
      </table>

      <h3 style="color:#2b2d42;font-size:15px;margin-bottom:8px;">Mensaje del Cliente:</h3>
      <div class="message-box">${escapeHtml(lead.mensaje)}</div>

      <div class="actions">
        ${waBtn}
        <a href="mailto:${escapeHtml(lead.email)}?subject=${encodeURIComponent(`Re: ${lead.motivo} - NED`)}" class="action-btn">Responder correo</a>
        ${clarityBtn}
      </div>
    </div>
    <div class="footer">
      Generado automáticamente por NED Growth Worker (ned.mobi / ned.com.co).
    </div>
  </div>
</body>
</html>`;
}

function buildAutoReplyHtml(nombre, motivo) {
  const motivoLower = String(motivo || "").toLowerCase();
  let nextStep =
    "Nuestro equipo revisará tu consulta y te responderá pronto con los detalles que necesitas para empezar con NED.";

  if (motivoLower.includes("enterprise") || motivoLower.includes("multisede")) {
    nextStep =
      "Un especialista en cuentas Enterprise y multisede revisará tu caso para proponerte una demo ajustada al número de sedes de tu marca.";
  } else if (motivoLower.includes("pos")) {
    nextStep =
      "Nuestro equipo técnico y comercial revisará tu requerimiento de integración POS para enviarte el flujo compatible con tu sistema de caja.";
  } else if (motivoLower.includes("plan") || motivoLower.includes("precio")) {
    nextStep =
      "Mientras te respondemos, puedes comparar planes en ned.mobi/pages/planes.html o ajustar tu cálculo en el Simulador Plan de Puntos.";
  }

  return `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
</head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#f8fafc;color:#1e293b;margin:0;padding:24px;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
    <div style="background:#2b2d42;padding:24px;text-align:center;border-bottom:4px solid #c4227d;">
      <h1 style="color:#ffffff;margin:0;font-size:20px;">¡Recibimos tu mensaje en NED!</h1>
    </div>
    <div style="padding:26px;">
      <p style="font-size:15px;line-height:1.6;">Hola <strong>${escapeHtml(nombre)}</strong>,</p>
      <p style="font-size:15px;line-height:1.6;">Gracias por escribirnos sobre <strong>${escapeHtml(motivo)}</strong>. ${escapeHtml(nextStep)}</p>
      <p style="font-size:14px;color:#475569;line-height:1.6;">Si deseas agregar más detalles, solo responde a este correo y llegará directo a nuestro equipo (<strong>info@ned.mobi</strong>).</p>
      <div style="margin-top:22px;text-align:center;">
        <a href="https://ned.mobi/pages/simulador-plan-puntos.html" style="display:inline-block;background:#c4227d;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:8px;font-weight:700;font-size:14px;">Ir al Simulador Plan de Puntos</a>
      </div>
    </div>
    <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px;text-align:center;font-size:12px;color:#94a3b8;">
      NED · Fidelización y puntos para negocios en Colombia (ned.mobi)
    </div>
  </div>
</body>
</html>`;
}

async function sendResendEmail(apiKey, payload) {
  const res = await fetchWithTimeout(
    "https://api.resend.com/emails",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
    6000
  );
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

async function syncToGoogleSheets(env, lead, scoring) {
  const url = cleanString(env.GOOGLE_SHEETS_WEBHOOK_URL, 500);
  if (!url) return false;

  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "follow",
        body: JSON.stringify({
          secret: env.GOOGLE_SHEETS_SECRET || "",
          lead: {
            external_id: lead.external_id,
            created_at: new Date().toISOString(),
            score: scoring.score,
            tier: scoring.tier,
            nombre: lead.nombre,
            email: lead.email,
            telefono: lead.telefono,
            motivo: lead.motivo,
            city: lead.city,
            country_code: lead.country_code,
            utm_source: lead.utm_source,
            utm_medium: lead.utm_medium,
            utm_campaign: lead.utm_campaign,
            utm_content: lead.utm_content,
            milestones: lead.milestones,
            pages_visited: lead.pages_visited,
            simulator_summary: lead.simulator_summary,
            clarity_session_id: lead.clarity_session_id,
          },
        }),
      },
      5000
    );
    return res.ok;
  } catch (err) {
    console.error("Google Sheets sync error:", err?.message || err);
    return false;
  }
}

async function syncToNedBack(env, lead, sheetsSynced) {
  const url = cleanString(env.NED_BACK_LEAD_WEBHOOK_URL, 500);
  const secret = cleanString(env.NED_BACK_WEBHOOK_SECRET, 255);
  if (!url || !secret) return false;

  try {
    const res = await fetchWithTimeout(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${secret}`,
        },
        body: JSON.stringify({
          ...lead,
          sheets_synced: Boolean(sheetsSynced),
        }),
      },
      5000
    );
    if (!res.ok) {
      console.error("ned_back webhook status:", res.status);
    }
    return res.ok;
  } catch (err) {
    console.error("ned_back sync error:", err?.message || err);
    return false;
  }
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (request.method !== "POST") {
      return new Response(
        JSON.stringify({ success: false, error: "Método no permitido" }),
        { status: 405, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    try {
      const data = await request.json();

      // Protección Honeypot antispam
      if (data.website_hp && String(data.website_hp).trim() !== "") {
        return new Response(
          JSON.stringify({ success: true, message: "Mensaje procesado con éxito" }),
          { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }

      const nombre = cleanString(data.nombre, 150);
      const email = cleanString(data.email, 191);
      const telefono = cleanString(data.telefono, 50);
      const motivo = cleanString(data.motivo || "Contacto General", 150);
      const mensaje = cleanString(data.mensaje, 4000);

      if (!nombre || nombre.length < 2) {
        return new Response(
          JSON.stringify({ success: false, error: "Por favor proporciona un nombre válido." }),
          { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        return new Response(
          JSON.stringify({ success: false, error: "Por favor proporciona un correo electrónico válido." }),
          { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }

      if (!mensaje || mensaje.length < 5) {
        return new Response(
          JSON.stringify({ success: false, error: "El mensaje debe tener al menos 5 caracteres." }),
          { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }

      const resendApiKey = env.RESEND_API_KEY;
      if (!resendApiKey) {
        return new Response(
          JSON.stringify({
            success: false,
            error: "Error de configuración en el servidor (Falta RESEND_API_KEY).",
          }),
          { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }

      // Contexto enviado por contacto.js (respetando consentimiento)
      const rawCtx = data.context && typeof data.context === "object" ? data.context : {};
      const consentAnalytics = Boolean(rawCtx.consent?.analytics);
      const consentMarketing = Boolean(rawCtx.consent?.marketing);
      const attribution = rawCtx.attribution && typeof rawCtx.attribution === "object" ? rawCtx.attribution : {};
      const journey = rawCtx.journey && typeof rawCtx.journey === "object" ? rawCtx.journey : {};
      const cf = request.cf && typeof request.cf === "object" ? request.cf : {};

      const deviceRaw = cleanString(journey.device_type, 16).toLowerCase();
      const deviceType = ["mobile", "tablet", "desktop"].includes(deviceRaw) ? deviceRaw : null;

      const externalId = generateUuid();
      const leadPayload = {
        external_id: externalId,
        nombre,
        email,
        telefono: telefono || null,
        motivo,
        mensaje,
        country_code: cleanString(cf.country || "", 2).toUpperCase() || null,
        city: cleanString(cf.city || "", 100) || null,
        region: cleanString(cf.region || "", 100) || null,
        device_type: deviceType,
        landing_page: consentAnalytics ? cleanString(journey.landing_page, 255) || null : null,
        utm_source: cleanString(attribution.utm_source, 100) || null,
        utm_medium: cleanString(attribution.utm_medium, 100) || null,
        utm_campaign: cleanString(attribution.utm_campaign, 150) || null,
        utm_term: cleanString(attribution.utm_term, 150) || null,
        utm_content: cleanString(attribution.utm_content, 150) || null,
        initial_referrer: cleanString(attribution.initial_referrer, 150) || null,
        gclid: consentMarketing ? cleanString(attribution.gclid, 150) || null : null,
        fbclid: consentMarketing ? cleanString(attribution.fbclid, 150) || null : null,
        fbp: consentMarketing ? cleanString(attribution.fbp, 150) || null : null,
        fbc: consentMarketing ? cleanString(attribution.fbc, 150) || null : null,
        clarity_session_id: consentAnalytics ? cleanString(journey.clarity_session_id, 100) || null : null,
        visitor_id: consentAnalytics ? cleanString(journey.visitor_id, 64) || null : null,
        session_id: consentAnalytics ? cleanString(journey.session_id, 64) || null : null,
        consent_analytics: consentAnalytics,
        consent_marketing: consentMarketing,
        milestones: consentAnalytics ? cleanStringArray(journey.milestones, 20, 64) : [],
        pages_visited: consentAnalytics ? cleanStringArray(journey.pages_visited, 15, 255) : [],
        simulator_summary:
          consentAnalytics && journey.simulator_summary && typeof journey.simulator_summary === "object"
            ? {
                method: cleanString(journey.simulator_summary.method, 40) || null,
                business_type: cleanString(journey.simulator_summary.business_type, 60) || null,
                is_viable: Boolean(journey.simulator_summary.is_viable),
              }
            : null,
      };

      const scoring = calculateLeadScore(leadPayload);
      const destinationEmail = env.DESTINATION_EMAIL || "info@ned.mobi";
      const senderEmail = env.SENDER_EMAIL || "NED Web Contacto <contacto@ned.mobi>";
      const clarityProjectId = env.CLARITY_PROJECT_ID || "zkaimy66uj";
      const enableAutoReply = String(env.ENABLE_AUTOREPLY ?? "true").toLowerCase() !== "false";

      const fechaHora = new Date().toLocaleString("es-CO", {
        timeZone: "America/Bogota",
        dateStyle: "full",
        timeStyle: "medium",
      });

      const whatsAppUrl = buildWhatsAppUrl(telefono, nombre, motivo);
      const clarityUrl = buildClarityUrl(
        clarityProjectId,
        leadPayload.clarity_session_id,
        leadPayload.landing_page
      );

      const subjectPrefix =
        scoring.tier === "caliente"
          ? "[🔥 LEAD CALIENTE]"
          : scoring.tier === "tibio"
          ? "[⚡ LEAD TIBIO]"
          : "[Contacto Web NED]";

      const adminEmail = await sendResendEmail(resendApiKey, {
        from: senderEmail,
        to: [destinationEmail],
        reply_to: email,
        subject: `${subjectPrefix} ${motivo} - ${nombre} (${scoring.score} pts)`,
        html: buildAdminEmailHtml(leadPayload, scoring, clarityUrl, whatsAppUrl, fechaHora),
      });

      if (!adminEmail.ok) {
        console.error("Resend API Error:", adminEmail.body);
        return new Response(
          JSON.stringify({
            success: false,
            error: adminEmail.body?.message || "Error al enviar el correo a través de Resend.",
          }),
          { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
        );
      }

      const backgroundTask = (async () => {
        const autoReplyPromise = enableAutoReply
          ? sendResendEmail(resendApiKey, {
              from: senderEmail,
              to: [email],
              reply_to: destinationEmail,
              subject: `Recibimos tu consulta en NED — ${motivo}`,
              html: buildAutoReplyHtml(nombre, motivo),
            }).catch((err) => {
              console.error("Auto-reply error:", err?.message || err);
              return null;
            })
          : Promise.resolve(null);

        const syncChainPromise = (async () => {
          const sheetsSynced = await syncToGoogleSheets(env, leadPayload, scoring);
          await syncToNedBack(env, leadPayload, sheetsSynced);
        })();

        await Promise.allSettled([autoReplyPromise, syncChainPromise]);
      })();

      if (ctx && typeof ctx.waitUntil === "function") {
        ctx.waitUntil(backgroundTask);
      } else {
        await backgroundTask;
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "¡Mensaje enviado con éxito! Nos comunicaremos contigo pronto.",
          id: adminEmail.body?.id,
          lead_id: externalId,
        }),
        { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    } catch (err) {
      console.error("Worker Error:", err);
      return new Response(
        JSON.stringify({ success: false, error: "Error interno procesando la solicitud." }),
        { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }
  },
};
