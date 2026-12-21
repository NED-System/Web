/**
 * NED - Personalización Dinámica (UTMs por nicho + Barra para visitantes recurrentes)
 * Respeta estrictamente el consentimiento de cookies guardado en localStorage.
 */
(function () {
  "use strict";

  const CONSENT_KEY = "ned_cookie_consent_v1";
  const JOURNEY_KEY = "ned_visitor_journey_v1";
  const UTM_KEY = "ned_utm_attribution";
  const DISMISSED_KEY = "ned_return_bar_dismissed";

  const NICHE_PROFILES = [
    {
      btype: "barberia",
      pattern: /barber|peluqu|salon|belleza|spa|estetica/i,
      badge: "Simulador para Barberías y Centros de Belleza",
      subtitle:
        "Calcula en 1 minuto si un premio en servicios o cortes hace que tus clientes vuelvan más seguido y aumenten tus ingresos.",
      placeholder: "Ej. Corte de cabello o perfilado de barba",
    },
    {
      btype: "comidas",
      pattern: /restaur|gastro|comida|cafe|panader|hamburg|pizza/i,
      badge: "Simulador para Restaurantes y Cafés",
      subtitle:
        "Calcula en 1 minuto cómo premiar mesas y pedidos frecuentes para aumentar la recompra sin sacrificar el margen de tus platos.",
      placeholder: "Ej. Un Café Especial o Hamburguesa Clásica",
    },
    {
      btype: "tienda",
      pattern: /tienda|comercio|retail|ropa|minimercado|abarrote|mascota/i,
      badge: "Simulador para Tiendas y Comercios",
      subtitle:
        "Calcula en 1 minuto un plan de puntos rentable para subir el ticket promedio y fidelizar compradores recurrentes.",
      placeholder: "Ej. Bono de $10.000 en tu próxima compra",
    },
  ];

  let hasPersonalizedSimulator = false;

  function safeJsonParse(raw) {
    try {
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function safeLocalGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSessionGet(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeSessionSet(key, val) {
    try {
      window.sessionStorage.setItem(key, val);
    } catch (_) {
      // Ignorar
    }
  }

  function getBasePath() {
    const path = window.location.pathname || "/";
    if (path.includes("/pages/")) {
      return path.replace(/\/pages\/.*$/, "/");
    }
    if (path.includes("/b/")) {
      return path.replace(/\/b\/.*$/, "/");
    }
    return "/";
  }

  function getAttributionSignal() {
    const params = new URLSearchParams(window.location.search);
    const stored = safeJsonParse(safeSessionGet(UTM_KEY)) || {};
    const utmContent = params.get("utm_content") || stored.utm_content || "";
    const utmCampaign = params.get("utm_campaign") || stored.utm_campaign || "";
    return `${utmContent} ${utmCampaign}`.trim();
  }

  function personalizeSimulator() {
    if (hasPersonalizedSimulator) return;
    const path = (window.location.pathname || "").toLowerCase();
    if (!path.includes("simulador-plan-puntos")) return;

    const signal = getAttributionSignal();
    if (!signal) return;

    const profile = NICHE_PROFILES.find((p) => p.pattern.test(signal));
    if (!profile) return;

    hasPersonalizedSimulator = true;

    const badge = document.querySelector(".simulador-badge");
    if (badge) badge.textContent = profile.badge;

    const subtitle = document.querySelector(".simulador-subtitle");
    if (subtitle) subtitle.textContent = profile.subtitle;

    const rewardInput = document.getElementById("m3-input-reward-name");
    if (rewardInput) rewardInput.setAttribute("placeholder", profile.placeholder);

    const btypeBtn = document.querySelector(
      `[data-m3-btype="${profile.btype}"]`
    );
    if (btypeBtn && typeof btypeBtn.click === "function") {
      btypeBtn.click();
    }
  }

  function shouldShowReturnBar() {
    if (safeSessionGet(DISMISSED_KEY) === "1") return false;
    if (document.getElementById("ned-return-bar")) return false;

    const path = (window.location.pathname || "/").toLowerCase();
    const allowed =
      path === "/" ||
      path === "/index.html" ||
      path.includes("/pages/negocios") ||
      path.includes("/pages/planes") ||
      path.includes("/pages/integracion-pos");
    if (!allowed) return false;

    // No solapar con el banner de cookies si está visible o no existe todavía
    const cookieBanner = document.getElementById("ned-cookie-banner");
    if (!cookieBanner || !cookieBanner.hidden) return false;

    const consent = safeJsonParse(safeLocalGet(CONSENT_KEY));
    if (!consent || !consent.analytics) return false;

    const journey = safeJsonParse(safeLocalGet(JOURNEY_KEY));
    if (!journey || !Array.isArray(journey.milestones)) return false;

    const highIntent =
      journey.milestones.includes("use_simulador_puntos") ||
      journey.milestones.includes("view_planes");
    const alreadyLead = journey.milestones.includes("generate_lead");

    return highIntent && !alreadyLead;
  }

  function renderReturnBar() {
    if (!shouldShowReturnBar()) return;

    const journey = safeJsonParse(safeLocalGet(JOURNEY_KEY)) || { milestones: [] };
    const usedSimulator = journey.milestones.includes("use_simulador_puntos");
    const basePath = getBasePath();
    const message = usedSimulator
      ? "¿Activamos el plan de puntos que calculaste en NED? Te ayudamos gratis en 10 min."
      : "¿Tienes dudas sobre los planes de NED para tu negocio? Te asesoramos gratis.";

    const bar = document.createElement("aside");
    bar.id = "ned-return-bar";
    bar.className = "ned-return-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Continuar activación en NED");

    bar.innerHTML = `
      <p class="ned-return-bar-text"></p>
      <div class="ned-return-bar-actions">
        <a class="ned-return-bar-cta" href="${basePath}pages/contacto.html?motivo=planes">Hablar con un asesor</a>
        <button type="button" class="ned-return-bar-close" aria-label="Cerrar recordatorio">&times;</button>
      </div>
    `;

    const textEl = bar.querySelector(".ned-return-bar-text");
    if (textEl) textEl.textContent = message;

    const ctaEl = bar.querySelector(".ned-return-bar-cta");
    if (ctaEl) {
      ctaEl.addEventListener("click", () => {
        if (typeof window.nedTrack === "function") {
          window.nedTrack("click_contact_cta", {
            motivo: "planes",
            source: "return_visitor_bar",
          });
        }
      });
    }

    const closeBtn = bar.querySelector(".ned-return-bar-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        safeSessionSet(DISMISSED_KEY, "1");
        bar.remove();
      });
    }

    document.body.appendChild(bar);
  }

  function scheduleRun() {
    window.setTimeout(() => {
      personalizeSimulator();
      renderReturnBar();
    }, 60);
  }

  if (document.readyState === "complete") {
    scheduleRun();
  } else {
    window.addEventListener("load", scheduleRun, { once: true });
  }
})();
