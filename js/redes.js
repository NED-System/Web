/**
 * NED Leal — /redes/
 * Renderiza tarjetas y redes habilitadas desde window.NED_REDES_CONFIG,
 * detecta tienda móvil (iOS/Android), gestiona compartir/copiar y
 * habilita el configurador visual en ?editar=1 o ?config=1.
 */
(function () {
  "use strict";

  const PREVIEW_STORAGE_KEY = "ned_redes_preview_v1";

  const ICONS = {
    download: `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M4.5 18.5h15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    compass: `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.1"/><path d="m14.8 9.2-1.8 4.6-4.6 1.8 1.8-4.6 4.6-1.8Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`,
    instagram: `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" stroke-width="2.1"/><circle cx="12" cy="12" r="3.8" stroke="currentColor" stroke-width="2.1"/><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor"/></svg>`,
    tiktok: `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true"><path d="M14.5 4v10.2a3.7 3.7 0 1 1-3-3.63" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14.5 4c.8 2.4 2.6 4 5 4.3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    facebook: `<svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z"/></svg>`,
    x: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M18.244 3H21l-6.56 7.5L22 21h-5.95l-4.66-6.09L6.06 21H3.3l7.02-8.02L3 3h6.1l4.21 5.56L18.244 3Zm-1.04 16.2h1.65L8.26 4.7H6.49l10.714 14.5Z"/></svg>`,
    linkedin: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M6.5 8.5a1.75 1.75 0 1 1 0-3.5 1.75 1.75 0 0 1 0 3.5ZM5 10h3v9.5H5V10Zm5.2 0h2.9v1.3h.04c.4-.76 1.4-1.56 2.86-1.56 3.06 0 3.63 2.01 3.63 4.63v5.13h-3v-4.55c0-1.08-.02-2.48-1.51-2.48-1.52 0-1.75 1.18-1.75 2.4v4.63h-3V10Z"/></svg>`,
    youtube: `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4" stroke="currentColor" stroke-width="2.1"/><path d="m10.5 9.5 4.8 2.5-4.8 2.5v-5Z" fill="currentColor"/></svg>`,
    whatsapp: `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true"><path d="M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.4-1.1A8.5 8.5 0 1 0 12 3.5Z" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M9.4 8.8c.2-.4.4-.4.6-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .4-.1.6l-.4.5c-.1.1-.2.3-.1.5.4.8 1.1 1.5 1.9 1.9.2.1.4 0 .5-.1l.5-.4c.2-.1.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .2 0 .4-.4.6-.5.3-1.4.5-2.6.1-1.6-.6-3.7-2.4-4.5-4.3-.4-1.2-.2-2.1.2-2.6Z" fill="currentColor"/></svg>`,
    store: `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true"><path d="M4 9.5 5.5 4.5h13L20 9.5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0Z" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M5.5 11.5V19a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-7.5" stroke="currentColor" stroke-width="2.1"/></svg>`,
    playstore: `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M4.5 3.6a1 1 0 0 0-.5.88v15.04a1 1 0 0 0 .5.88l8.3-8.4L4.5 3.6Zm9.5 9.6-1.9 1.9 4.5 2.56c.6.34 1.24-.08 1.24-.75 0-.34-.17-.66-.46-.84l-3.38-2.87Zm0-2.4 3.38-2.87c.29-.18.46-.5.46-.84 0-.67-.64-1.09-1.24-.75L12.1 8.9l1.9 1.9Z"/></svg>`,
    appstore: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="M12 4.5 5.5 16.5M12 4.5l6.5 12M4.5 14h15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    dots: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="18.5" r="1.7"/></svg>`,
  };

  function getIcon(name) {
    return ICONS[name] || ICONS.compass;
  }

  function isAppleDevice() {
    const ua = navigator.userAgent || navigator.vendor || window.opera || "";
    const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const isMac =
      /Macintosh|MacIntel|MacPPC|Mac68K/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return isIOS || isMac;
  }

  function isEditorMode() {
    const params = new URLSearchParams(window.location.search);
    return params.get("editar") === "1" || params.get("config") === "1";
  }

  function cloneConfig(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadEffectiveConfig() {
    const base = cloneConfig(window.NED_REDES_CONFIG || {});
    if (!isEditorMode()) {
      return base;
    }
    try {
      const saved = window.localStorage.getItem(PREVIEW_STORAGE_KEY);
      if (!saved) return base;
      const overrides = JSON.parse(saved);
      if (Array.isArray(base.links) && overrides.links) {
        base.links.forEach((item) => {
          if (Object.prototype.hasOwnProperty.call(overrides.links, item.id)) {
            item.enabled = Boolean(overrides.links[item.id]);
          }
        });
      }
      if (Array.isArray(base.socialIcons) && overrides.socialIcons) {
        base.socialIcons.forEach((item) => {
          if (Object.prototype.hasOwnProperty.call(overrides.socialIcons, item.id)) {
            item.enabled = Boolean(overrides.socialIcons[item.id]);
          }
        });
      }
      if (base.localBanner && typeof overrides.localBannerEnabled === "boolean") {
        base.localBanner.enabled = overrides.localBannerEnabled;
      }
    } catch (_) {
      // Ignorar errores de parseo en vista previa
    }
    return base;
  }

  function savePreviewOverrides(cfg) {
    if (!isEditorMode()) return;
    try {
      const payload = {
        links: Object.fromEntries((cfg.links || []).map((l) => [l.id, Boolean(l.enabled)])),
        socialIcons: Object.fromEntries(
          (cfg.socialIcons || []).map((s) => [s.id, Boolean(s.enabled)])
        ),
        localBannerEnabled: Boolean(cfg.localBanner && cfg.localBanner.enabled),
      };
      window.localStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify(payload));
    } catch (_) {
      // Ignorar si localStorage no está disponible
    }
  }

  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById("redesToast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const area = document.createElement("textarea");
        area.value = text;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        area.remove();
      }
      showToast(successMsg || "Enlace copiado");
    } catch (_) {
      showToast("No se pudo copiar");
    }
  }

  async function shareUrl(title, text, url) {
    const absoluteUrl = new URL(url, window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: absoluteUrl });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    await copyText(absoluteUrl, "Enlace copiado para compartir");
  }

  function resolveLinkDetails(item) {
    const apple = isAppleDevice();
    if (item.autoStore) {
      return {
        url: apple ? item.iosUrl || item.url : item.androidUrl || item.url,
        subtitle: apple ? item.iosLabel || "App Store" : item.androidLabel || "Google Play",
        subtitleIcon: apple ? "appstore" : "playstore",
      };
    }
    return {
      url: item.url,
      subtitle: item.subtitle || "",
      subtitleIcon: null,
    };
  }

  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === "string") el.textContent = text;
    return el;
  }

  function renderProfile(cfg) {
    const profile = cfg.profile || {};
    const homeBtn = document.getElementById("brandHomeBtn");
    const logoImg = document.getElementById("profileLogo");
    const handleEl = document.getElementById("profileHandle");
    const taglineEl = document.getElementById("profileTagline");
    const badgesEl = document.getElementById("profileBadges");

    if (homeBtn && profile.homeUrl) homeBtn.href = profile.homeUrl;
    if (logoImg && profile.logo) logoImg.src = profile.logo;
    if (handleEl && profile.handle) handleEl.textContent = profile.handle;
    if (taglineEl && profile.tagline) taglineEl.textContent = profile.tagline;

    if (badgesEl) {
      const badges = profile.badges || [];
      badgesEl.replaceChildren();
      badgesEl.hidden = badges.length === 0;
      badges.forEach((badge) => {
        const tone = badge.tone || "yellow";
        const pill = createEl("span", `pill-badge pill-badge--${tone}`, badge.text);
        badgesEl.appendChild(pill);
      });
    }
  }

  function renderLinks(cfg) {
    const list = document.getElementById("redesLinksList");
    if (!list) return;
    list.replaceChildren();

    const activeLinks = (cfg.links || []).filter((item) => item.enabled === true);

    if (activeLinks.length === 0) {
      const empty = createEl(
        "li",
        "redes-empty-state",
        "No hay enlaces activos. Habilita al menos uno en js/redes-config.js."
      );
      list.appendChild(empty);
      return;
    }

    activeLinks.forEach((item) => {
      const details = resolveLinkDetails(item);
      const li = createEl("li", "redes-link-item");
      const shadowTone = item.shadow === "yellow" ? "yellow" : "magenta";
      const card = createEl("div", `redes-link-card redes-link-card--${shadowTone}`);

      const anchor = createEl("a", "redes-link-main");
      anchor.href = details.url;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";

      const iconBox = createEl("span", "redes-link-icon");
      iconBox.innerHTML = getIcon(item.icon);

      const textCol = createEl("span", "redes-link-text");
      const titleRow = createEl("span", "redes-link-title-row");
      titleRow.appendChild(createEl("span", "redes-link-title", item.title));

      if (item.badge) {
        const badgeTone = item.badgeTone || "yellow";
        titleRow.appendChild(
          createEl("span", `redes-link-badge pill-badge--${badgeTone}`, item.badge)
        );
      }
      textCol.appendChild(titleRow);

      if (details.subtitle) {
        const subEl = createEl("span", "redes-link-subtitle");
        if (details.subtitleIcon) {
          const subIcon = createEl("span");
          subIcon.style.display = "inline-flex";
          subIcon.innerHTML = getIcon(details.subtitleIcon).replace(
            /width="\d+" height="\d+"/,
            'width="14" height="14"'
          );
          subEl.appendChild(subIcon);
        }
        subEl.appendChild(document.createTextNode(details.subtitle));
        textCol.appendChild(subEl);
      }

      anchor.appendChild(iconBox);
      anchor.appendChild(textCol);

      const moreBtn = createEl("button", "redes-link-more");
      moreBtn.type = "button";
      moreBtn.setAttribute("aria-label", `Opciones para ${item.title}`);
      moreBtn.innerHTML = getIcon("dots");
      moreBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        openActionSheet(item.title, details.url);
      });

      card.appendChild(anchor);
      card.appendChild(moreBtn);
      li.appendChild(card);
      list.appendChild(li);
    });
  }

  function renderSocialIcons(cfg) {
    const row = document.getElementById("redesSocialRow");
    if (!row) return;
    row.replaceChildren();

    const activeIcons = (cfg.socialIcons || []).filter((item) => item.enabled === true);
    activeIcons.forEach((item) => {
      const li = document.createElement("li");
      const shadowTone = item.shadow === "magenta" ? "magenta" : "yellow";
      const a = createEl("a", `redes-social-btn redes-social-btn--${shadowTone}`);
      a.href = item.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.setAttribute("aria-label", item.label);
      a.title = item.label;
      a.innerHTML = getIcon(item.icon);
      li.appendChild(a);
      row.appendChild(li);
    });
  }

  function renderLocalBanner(cfg) {
    const section = document.getElementById("redesLocalCard");
    if (!section) return;
    const banner = cfg.localBanner;

    if (!banner || banner.enabled !== true) {
      section.hidden = true;
      section.replaceChildren();
      return;
    }

    section.hidden = false;
    section.replaceChildren();

    const media = createEl("div", "redes-local-media");
    const img = document.createElement("img");
    img.src = banner.image;
    img.alt = "Comercio local aliado a NED Leal";
    img.loading = "lazy";
    img.decoding = "async";
    media.appendChild(img);

    if (banner.badge) {
      media.appendChild(createEl("span", "pill-badge pill-badge--mint", banner.badge));
    }

    const body = createEl("div", "redes-local-body");
    const title = createEl("h2", "redes-local-title", banner.title);
    title.id = "localCardTitle";
    const desc = createEl("p", "redes-local-desc", banner.description);
    const cta = createEl("a", "redes-local-cta", `${banner.ctaText || "Explorar"} ↗`);
    cta.href = banner.ctaUrl || "/";
    cta.target = "_blank";
    cta.rel = "noopener noreferrer";

    body.appendChild(title);
    body.appendChild(desc);
    body.appendChild(cta);

    section.appendChild(media);
    section.appendChild(body);
  }

  let currentSheetUrl = "";
  let currentSheetTitle = "";

  function openActionSheet(title, url) {
    const dialog = document.getElementById("linkActionSheet");
    const titleEl = document.getElementById("actionSheetTitle");
    const urlEl = document.getElementById("actionSheetUrl");
    const openLink = document.getElementById("actionOpenLink");
    if (!dialog) return;

    const absoluteUrl = new URL(url, window.location.origin).href;
    currentSheetTitle = title;
    currentSheetUrl = absoluteUrl;

    if (titleEl) titleEl.textContent = title;
    if (urlEl) urlEl.textContent = absoluteUrl;
    if (openLink) openLink.href = absoluteUrl;

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function closeDialogById(id) {
    const dialog = document.getElementById(id);
    if (!dialog) return;
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }
  }

  function serializeConfigFile(cfg) {
    const json = JSON.stringify(cfg, null, 2);
    return (
      "/**\n" +
      " * NED Leal — Configuración centralizada de la página /redes/\n" +
      " * Cambia enabled: true / false para mostrar u ocultar cada elemento.\n" +
      " */\n" +
      `window.NED_REDES_CONFIG = ${json};\n`
    );
  }

  function renderAll(cfg) {
    renderProfile(cfg);
    renderLinks(cfg);
    renderSocialIcons(cfg);
    renderLocalBanner(cfg);
  }

  function initConfigurator(cfg) {
    if (!isEditorMode()) return;

    const fab = createEl("button", "redes-editor-fab", "⚙️ Configurar redes");
    fab.type = "button";
    fab.setAttribute("aria-label", "Abrir configurador de redes");
    document.body.appendChild(fab);

    const dialog = document.getElementById("redesConfigDialog");
    const body = document.getElementById("configControlsBody");
    const copyBtn = document.getElementById("copyConfigCodeBtn");
    const resetBtn = document.getElementById("resetConfigBtn");

    function buildControls() {
      if (!body) return;
      body.replaceChildren();

      const groups = [
        { title: "Tarjetas principales", items: cfg.links || [], type: "links" },
        { title: "Iconos inferiores", items: cfg.socialIcons || [], type: "social" },
      ];

      groups.forEach((group) => {
        const section = document.createElement("div");
        section.appendChild(createEl("p", "config-group-title", group.title));
        const list = createEl("div", "config-toggle-list");

        group.items.forEach((item) => {
          const row = createEl("label", "config-toggle-row");
          const meta = createEl("span", "config-toggle-meta");
          meta.appendChild(createEl("span", "config-toggle-name", item.title || item.label));
          meta.appendChild(createEl("span", "config-toggle-sub", item.url));

          const input = document.createElement("input");
          input.type = "checkbox";
          input.className = "config-switch";
          input.checked = Boolean(item.enabled);
          input.addEventListener("change", () => {
            item.enabled = input.checked;
            savePreviewOverrides(cfg);
            renderAll(cfg);
          });

          row.appendChild(meta);
          row.appendChild(input);
          list.appendChild(row);
        });

        section.appendChild(list);
        body.appendChild(section);
      });

      if (cfg.localBanner) {
        const section = document.createElement("div");
        section.appendChild(createEl("p", "config-group-title", "Módulos"));
        const list = createEl("div", "config-toggle-list");
        const row = createEl("label", "config-toggle-row");
        const meta = createEl("span", "config-toggle-meta");
        meta.appendChild(createEl("span", "config-toggle-name", "Tarjeta comercios locales"));
        meta.appendChild(createEl("span", "config-toggle-sub", cfg.localBanner.title));

        const input = document.createElement("input");
        input.type = "checkbox";
        input.className = "config-switch";
        input.checked = Boolean(cfg.localBanner.enabled);
        input.addEventListener("change", () => {
          cfg.localBanner.enabled = input.checked;
          savePreviewOverrides(cfg);
          renderAll(cfg);
        });

        row.appendChild(meta);
        row.appendChild(input);
        list.appendChild(row);
        section.appendChild(list);
        body.appendChild(section);
      }
    }

    fab.addEventListener("click", () => {
      buildControls();
      if (dialog && typeof dialog.showModal === "function") {
        dialog.showModal();
      } else if (dialog) {
        dialog.setAttribute("open", "");
      }
    });

    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        copyText(serializeConfigFile(cfg), "redes-config.js copiado al portapapeles");
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        try {
          window.localStorage.removeItem(PREVIEW_STORAGE_KEY);
        } catch (_) {}
        const fresh = cloneConfig(window.NED_REDES_CONFIG || {});
        cfg.links = fresh.links;
        cfg.socialIcons = fresh.socialIcons;
        cfg.localBanner = fresh.localBanner;
        buildControls();
        renderAll(cfg);
        showToast("Configuración restablecida");
      });
    }
  }

  function bindStaticEvents(cfg) {
    const shareBtn = document.getElementById("sharePageBtn");
    if (shareBtn) {
      shareBtn.addEventListener("click", () => {
        shareUrl(
          `${(cfg.profile && cfg.profile.handle) || "@nedleal"} | NED Leal`,
          (cfg.profile && cfg.profile.tagline) || "Disfruta el poder de la Lealtad",
          window.location.origin + window.location.pathname
        );
      });
    }

    document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        closeDialogById(btn.getAttribute("data-close-dialog"));
      });
    });

    ["linkActionSheet", "redesConfigDialog"].forEach((id) => {
      const dialog = document.getElementById(id);
      if (!dialog) return;
      dialog.addEventListener("click", (e) => {
        if (e.target === dialog) closeDialogById(id);
      });
    });

    const copySheetBtn = document.getElementById("actionCopyLink");
    if (copySheetBtn) {
      copySheetBtn.addEventListener("click", () => {
        copyText(currentSheetUrl, "Enlace copiado");
        closeDialogById("linkActionSheet");
      });
    }

    const shareSheetBtn = document.getElementById("actionShareLink");
    if (shareSheetBtn) {
      shareSheetBtn.addEventListener("click", () => {
        shareUrl(currentSheetTitle, currentSheetTitle, currentSheetUrl);
        closeDialogById("linkActionSheet");
      });
    }
  }

  function init() {
    const cfg = loadEffectiveConfig();
    renderAll(cfg);
    bindStaticEvents(cfg);
    initConfigurator(cfg);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
