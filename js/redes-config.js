/**
 * ============================================================================
 * NED Leal — Configuración centralizada de la página /redes/
 * ============================================================================
 * Para habilitar o deshabilitar cualquier red o enlace, cambia:
 *   enabled: true   -> Se muestra en la página
 *   enabled: false  -> Se oculta de la página
 *
 * Tip: También puedes abrir /redes/?editar=1 en tu navegador para probar los
 * cambios en vivo y copiar este archivo actualizado con un clic.
 * ============================================================================
 */
window.NED_REDES_CONFIG = {
  profile: {
    handle: "@nedleal",
    tagline: "Disfruta el poder de la Lealtad",
    logo: "/assets/logo/Logo_NED_ico.png",
    homeUrl: "/",
    badges: [
      { text: "Comercios locales", tone: "yellow" },
      { text: "Puntos & premios", tone: "pink" },
    ],
  },

  // Tarjetas principales (enlaces verticales)
  links: [
    {
      id: "descarga-app",
      enabled: true,
      title: "Descarga la app",
      autoStore: true,
      iosLabel: "App Store",
      androidLabel: "Google Play",
      iosUrl: "https://apps.apple.com/app/nedleal/id6760373778",
      androidUrl: "https://play.google.com/store/apps/details?id=com.nedsystem.movil",
      url: "/descargar/",
      badge: "Gratis",
      badgeTone: "yellow",
      shadow: "magenta",
      icon: "download",
    },
    {
      id: "web",
      enabled: true,
      title: "Visita nuestra Web",
      subtitle: "ned.com.co",
      url: "https://ned.com.co/",
      shadow: "yellow",
      icon: "compass",
    },
    {
      id: "instagram",
      enabled: true,
      title: "Instagram",
      subtitle: "@ned_leal",
      url: "https://www.instagram.com/ned_leal",
      shadow: "magenta",
      icon: "instagram",
    },
    {
      id: "tiktok",
      enabled: true,
      title: "TikTok",
      subtitle: "@nedmobi",
      url: "https://tiktok.com/@nedmobi",
      shadow: "yellow",
      icon: "tiktok",
    },
    {
      id: "facebook",
      enabled: false,
      title: "Facebook",
      subtitle: "/nedleal",
      url: "https://www.facebook.com/nedleal",
      shadow: "magenta",
      icon: "facebook",
    },
    {
      id: "youtube",
      enabled: false,
      title: "YouTube",
      subtitle: "Tutoriales NED",
      url: "https://www.youtube.com/@nedleal",
      shadow: "yellow",
      icon: "youtube",
    },
    {
      id: "linkedin",
      enabled: false,
      title: "LinkedIn",
      subtitle: "NED System",
      url: "https://www.linkedin.com/company/nedleal/",
      shadow: "magenta",
      icon: "linkedin",
    },
    {
      id: "whatsapp",
      enabled: false,
      title: "Contacto y Soporte",
      subtitle: "Escríbenos",
      url: "https://ned.com.co/pages/contacto.html",
      shadow: "yellow",
      icon: "whatsapp",
    },
    {
      id: "negocios",
      enabled: false,
      title: "¿Tienes un negocio?",
      subtitle: "Planes de fidelización",
      url: "https://ned.com.co/pages/negocios.html",
      badge: "Comercios",
      badgeTone: "mint",
      shadow: "magenta",
      icon: "store",
    },
  ],

  // Fila inferior de iconos compactos
  socialIcons: [
    {
      id: "playstore",
      enabled: true,
      label: "Google Play",
      url: "https://play.google.com/store/apps/details?id=com.nedsystem.movil",
      icon: "playstore",
      shadow: "yellow",
    },
    {
      id: "appstore",
      enabled: true,
      label: "App Store",
      url: "https://apps.apple.com/app/nedleal/id6760373778",
      icon: "appstore",
      shadow: "magenta",
    },
    {
      id: "facebook",
      enabled: true,
      label: "Facebook",
      url: "https://www.facebook.com/nedleal",
      icon: "facebook",
      shadow: "yellow",
    },
    {
      id: "x",
      enabled: true,
      label: "X (Twitter)",
      url: "https://twitter.com/NEDmobi",
      icon: "x",
      shadow: "magenta",
    },
    {
      id: "linkedin",
      enabled: true,
      label: "LinkedIn",
      url: "https://www.linkedin.com/company/nedleal/",
      icon: "linkedin",
      shadow: "yellow",
    },
    {
      id: "instagram",
      enabled: false,
      label: "Instagram",
      url: "https://www.instagram.com/ned_leal",
      icon: "instagram",
      shadow: "magenta",
    },
    {
      id: "tiktok",
      enabled: false,
      label: "TikTok",
      url: "https://tiktok.com/@nedmobi",
      icon: "tiktok",
      shadow: "yellow",
    },
    {
      id: "youtube",
      enabled: false,
      label: "YouTube",
      url: "https://www.youtube.com/@nedleal",
      icon: "youtube",
      shadow: "magenta",
    },
  ],

  // Módulo destacado de comercios locales (debajo de los iconos sociales)
  localBanner: {
    enabled: true,
    badge: "Comercios locales",
    title: "Apoya y gana en tus favoritos",
    description:
      "Acumula puntos, descuentos y premios en los negocios de tu barrio con NED Leal.",
    image: "/assets/redes/comercio-local.jpg",
    ctaText: "Explorar NED",
    ctaUrl: "https://ned.com.co/pages/consumidores.html",
  },
};
