// Footer component
const footerTemplate = document.createElement('template');

// Función para determinar la ruta base correcta
function getBasePath() {
    const currentPath = window.location.pathname;
    const normalizedPath = currentPath.endsWith('/') ? currentPath : currentPath + '/';

    if (normalizedPath === '/' || normalizedPath.endsWith('/index.html')) {
        return './';
    }

    if (normalizedPath.includes('/pages/')) {
        return normalizedPath.replace(/\/pages\/.*$/, '/');
    }

    if (normalizedPath.includes('/b/')) {
        return normalizedPath.replace(/\/b\/.*$/, '/');
    }

    return './';
}

// Crear el footer con la ruta base correcta
function createFooter() {
    const basePath = getBasePath();
    
    footerTemplate.innerHTML = `
        <footer class="footer">
            <section class="footer_seccion">
                <div class="footer_content">
                    <div class="footer_links">
                        <h3>INFORMACIÓN</h3>
                        <ul>
                            <li><a href="${basePath}pages/contacto.html">Formulario de contacto</a></li>
                            <li><a href="${basePath}redes/">Redes sociales</a></li>
                            <li><a href="https://play.google.com/store/apps/details?id=com.nedsystem.movil" target="_blank" rel="noopener noreferrer">Descarga la app Android</a></li>
                            <li><a href="https://apps.apple.com/app/nedleal/id6760373778" target="_blank" rel="noopener noreferrer">Descarga la app iOS</a></li>
                        </ul>
                    </div>
                    <div class="footer_links">
                        <h3>PÁGINAS</h3>
                        <ul>
                            <li><a href="${basePath}index.html">Inicio</a></li>
                            <li><a href="${basePath}pages/consumidores.html">Consumidores</a></li>
                            <li><a href="${basePath}pages/negocios.html">Negocios</a></li>
                            <li><a href="${basePath}pages/planes.html">Planes</a></li>
                            <li><a href="${basePath}pages/simulador-plan-puntos.html">Simulador Plan de Puntos</a></li>
                            <li><a href="${basePath}pages/compartir.html">Crear Flyer</a></li>
                            <li><a href="${basePath}pages/contacto.html">Contacto</a></li>
                            <li><a href="https://app.ned.mobi/" target="_blank" rel="noopener noreferrer">Web App (Iniciar Sesión)</a></li>
                        </ul>
                    </div>
                    <div class="footer_links">
                        <h3>CONSULTAS</h3>
                        <ul>
                            <li><a href="${basePath}pages/terminosycondiciones.html">Términos & Condiciones de uso</a></li>
                            <li><a href="${basePath}pages/privacidad.html">Política de privacidad</a></li>
                            <li><a href="${basePath}pages/eliminadatos.html">Política eliminación de datos</a></li>
                            <li><a href="${basePath}b/nedleal/aviso-privacidad">Aviso de Privacidad (Mostrador)</a></li>
                            <li><a href="${basePath}pages/integracion-pos.html">Integración POS (Pro & Premium)</a></li>
                            <li><a href="${basePath}pages/contacto.html">Contacto y Soporte</a></li>
                            <li><a href="#cookies" id="ned-cookie-settings-link">Configurar cookies</a></li>
                        </ul>
                    </div>
                    <div class="footer__suscribirse">
                        <h3>BOLETÍN</h3>
                        <p>Te compartimos historias, ejemplos de otros negocios, experiencias de clientes, información útil y más…</p>
                        <a href="https://nedmobi.notion.site/1990e0b664ca80deae99f06d63544e81?pvs=105" class="unirme_button footer_sub_btn" target="_blank" rel="noopener noreferrer" aria-label="Suscribirse al boletín">Suscribirme</a>
                    </div>
                </div>
                <div class="footer_bottom">
                    <p>&copy; 2026 - NED System S.A.S. Todos los derechos reservados.</p>
                </div>
            </section>
        </footer>
    `;
}

createFooter();

function injectAnalyticsAssets() {
    const basePath = getBasePath();

    if (!document.getElementById('ned-cookies-css')) {
        const link = document.createElement('link');
        link.id = 'ned-cookies-css';
        link.rel = 'stylesheet';
        link.href = `${basePath}styles/cookies.css?v=8.6`;
        document.head.appendChild(link);
    }

    if (!document.getElementById('ned-analytics-js')) {
        const script = document.createElement('script');
        script.id = 'ned-analytics-js';
        script.src = `${basePath}js/analytics.js?v=8.6`;
        script.defer = true;
        document.head.appendChild(script);
    }

    if (!document.getElementById('ned-personalization-js')) {
        const pScript = document.createElement('script');
        pScript.id = 'ned-personalization-js';
        pScript.src = `${basePath}js/personalization.js?v=8.6`;
        pScript.defer = true;
        document.head.appendChild(pScript);
    }
}

function loadFooter() {
    injectAnalyticsAssets();

    const footerPlaceholder = document.getElementById('footer-placeholder');
    if (footerPlaceholder) {
        footerPlaceholder.appendChild(footerTemplate.content.cloneNode(true));
        const cookieSettingsLink = document.getElementById('ned-cookie-settings-link');
        if (cookieSettingsLink) {
            cookieSettingsLink.addEventListener('click', (event) => {
                event.preventDefault();
                if (typeof window.openNedCookieSettings === 'function') {
                    window.openNedCookieSettings();
                }
            });
        }
    }
}

// Cargar el footer cuando el DOM esté listo o inmediatamente si ya cargó
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadFooter);
} else {
    loadFooter();
}