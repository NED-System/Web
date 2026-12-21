/**
 * NED Growth — Google Apps Script Web App para Google Sheets
 *
 * INSTRUCCIONES (5 minutos):
 * 1. Crea una hoja de Google Sheets (ej. "NED Growth - Leads e Inversión").
 * 2. Ve a Extensiones -> Apps Script.
 * 3. Borra el código de ejemplo y pega este archivo completo.
 * 4. Ve a Configuración del proyecto (engranaje) -> Propiedades de secuencia de comandos:
 *    Agrega la propiedad:
 *      Nombre: SHEETS_WEBHOOK_SECRET
 *      Valor:  (una clave aleatoria larga, la misma que pondrás en Cloudflare Worker y ned_back)
 * 5. Haz clic en Implementar -> Nueva implementación:
 *    - Tipo: Aplicación web
 *    - Ejecutar como: Yo (tu cuenta)
 *    - Quién tiene acceso: Cualquier usuario
 * 6. Copia la URL (/exec) y configúrala en:
 *    - Cloudflare Worker secret: GOOGLE_SHEETS_WEBHOOK_URL
 *    - ned_back .env: WEB_GROWTH_SHEETS_WEBHOOK_URL
 */

const SHEET_LEADS = "Leads_Web";
const SHEET_SPENDS = "Inversion_Campanas";

const LEADS_HEADERS = [
  "Fecha",
  "Lead ID",
  "Score",
  "Tier",
  "Nombre",
  "Email",
  "Teléfono",
  "Motivo",
  "Ciudad",
  "País",
  "UTM Source",
  "UTM Medium",
  "UTM Campaign",
  "UTM Content",
  "Hitos",
  "Páginas Vistas",
  "Simulador",
  "Estado Comercial",
  "Notas",
  "Negocio NED ID",
];

const SPENDS_HEADERS = [
  "Fecha Inicio",
  "Fecha Fin",
  "Plataforma",
  "UTM Campaign",
  "Ciudad",
  "Inversion COP",
  "Clics",
  "Notas",
];

function jsonOutput(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getExpectedSecret() {
  return (
    PropertiesService.getScriptProperties().getProperty("SHEETS_WEBHOOK_SECRET") || ""
  ).trim();
}

function isAuthorized(providedSecret) {
  const expected = getExpectedSecret();
  if (!expected) return false;
  return String(providedSecret || "").trim() === expected;
}

function ensureSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    const headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight("bold");
    headerRange.setBackground("#2b2d42");
    headerRange.setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function leadIdExists(sheet, leadId) {
  if (!leadId) return false;
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  const values = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim() === String(leadId).trim()) {
      return true;
    }
  }
  return false;
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (!isAuthorized(body.secret)) {
      return jsonOutput({ ok: false, error: "Unauthorized" });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const leadsSheet = ensureSheet(ss, SHEET_LEADS, LEADS_HEADERS);
    ensureSheet(ss, SHEET_SPENDS, SPENDS_HEADERS);

    const lead = body.lead || {};
    const leadId = String(lead.external_id || "").trim();

    if (leadIdExists(leadsSheet, leadId)) {
      return jsonOutput({ ok: true, duplicate: true, lead_id: leadId });
    }

    const simulatorText = lead.simulator_summary
      ? `${lead.simulator_summary.business_type || "general"} | ${lead.simulator_summary.method || "servilleta"} | ${lead.simulator_summary.is_viable ? "Viable" : "Ajustar"}`
      : "";

    const fecha = lead.created_at
      ? Utilities.formatDate(new Date(lead.created_at), "America/Bogota", "yyyy-MM-dd HH:mm:ss")
      : Utilities.formatDate(new Date(), "America/Bogota", "yyyy-MM-dd HH:mm:ss");

    leadsSheet.appendRow([
      fecha,
      leadId,
      Number(lead.score || 0),
      String(lead.tier || "frio"),
      String(lead.nombre || ""),
      String(lead.email || ""),
      String(lead.telefono || ""),
      String(lead.motivo || ""),
      String(lead.city || ""),
      String(lead.country_code || ""),
      String(lead.utm_source || ""),
      String(lead.utm_medium || ""),
      String(lead.utm_campaign || ""),
      String(lead.utm_content || ""),
      Array.isArray(lead.milestones) ? lead.milestones.join(", ") : "",
      Array.isArray(lead.pages_visited) ? lead.pages_visited.join(" -> ") : "",
      simulatorText,
      "nuevo",
      "",
      "",
    ]);

    return jsonOutput({ ok: true, duplicate: false, lead_id: leadId });
  } catch (err) {
    return jsonOutput({ ok: false, error: String(err) });
  }
}

function sheetRowsToObjects(sheet, headers) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const data = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  return data.map((row) => {
    const obj = {};
    for (let i = 0; i < headers.length; i++) {
      obj[headers[i]] = row[i];
    }
    return obj;
  });
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!isAuthorized(params.secret)) {
      return jsonOutput({ ok: false, error: "Unauthorized" });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const leadsSheet = ensureSheet(ss, SHEET_LEADS, LEADS_HEADERS);
    const spendsSheet = ensureSheet(ss, SHEET_SPENDS, SPENDS_HEADERS);
    const action = String(params.action || "spends").toLowerCase();

    if (action === "leads") {
      return jsonOutput({
        ok: true,
        action: "leads",
        rows: sheetRowsToObjects(leadsSheet, LEADS_HEADERS),
      });
    }

    return jsonOutput({
      ok: true,
      action: "spends",
      rows: sheetRowsToObjects(spendsSheet, SPENDS_HEADERS),
    });
  } catch (err) {
    return jsonOutput({ ok: false, error: String(err) });
  }
}
