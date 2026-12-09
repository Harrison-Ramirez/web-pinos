/**
 * ============================================================================
 * LÓGICA PRINCIPAL — PINOS (TIENDA CON CARRITO MAYORISTA Y WHATSAPP)
 * ============================================================================
 * - Hidratación completa del sitio desde `CONFIG_NEGOCIO` (config.js)
 * - Generación automática de monograma si aún no hay logo en `img/brand/`
 * - Enlaces dinámicos de WhatsApp, Google Maps y redes sociales auto-ocultables
 * - Renderizado, búsqueda en tiempo real y filtrado del catálogo desde `PRODUCTOS`
 * - Galería multi-imagen (`imagenes: [...]`, compatible con `imagen: "..."`)
 * - Selector opcional de variantes (`variantes: [{ nombre, hex, imagenes }]`)
 * - Carrito de compras persistido en `localStorage` con descuento mayorista
 *   automático (pines surtidos) y checkout armado para WhatsApp
 * - Compatibilidad total con `getProductosActivos()`, `exportar_sheets.py` y
 *   `sincronizar_sheets.py`
 */

(function () {
  "use strict";

  const CFG = typeof CONFIG_NEGOCIO === "object" && CONFIG_NEGOCIO ? CONFIG_NEGOCIO : {};
  const LISTA_PRODUCTOS =
    typeof PRODUCTOS !== "undefined" && Array.isArray(PRODUCTOS) ? PRODUCTOS : [];

  const WA_CFG = CFG.whatsapp || {};
  const WA_NUMBER = String(WA_CFG.numero || "").replace(/\D/g, "");

  const MAYOREO_CFG = CFG.mayoreo || {};
  const MAYOREO_ACTIVO = MAYOREO_CFG.activo !== false;
  const MAYOREO_MIN = Math.max(1, Number(MAYOREO_CFG.minimoUnidades) || 5);
  const PRECIO_DETAL = Math.max(0, Number(MAYOREO_CFG.precioDetal) || 8000);
  const PRECIO_MAYOREO = Math.max(0, Number(MAYOREO_CFG.precioMayoreo) || 6000);

  const CART_STORAGE_KEY = "pinos_carrito_v1";

  let categoriaActiva = "Todos";
  let terminoBusqueda = "";
  const varianteSeleccionadaPorProducto = new Map();
  let carrito = [];
  let toastTimeoutId = null;

  // ---------------------------------------------------------------------------
  // 1. UTILIDADES GENERALES Y FORMATO MONEDA
  // ---------------------------------------------------------------------------
  function escapeHtml(text) {
    return String(text ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatCOP(valor) {
    const num = Number(valor) || 0;
    return "$" + new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(num);
  }

  function formatCOPFull(valor) {
    return `${formatCOP(valor)} COP`;
  }

  function getMonogram(nombre) {
    const words = String(nombre || "PN")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (words.length === 0) return "PN";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  function setTextBySelector(selector, value) {
    if (typeof value !== "string" || !value.trim()) return;
    document.querySelectorAll(selector).forEach((el) => {
      el.textContent = value;
    });
  }

  function syncBodyScrollLock() {
    const modal = document.getElementById("product-modal");
    const drawer = document.getElementById("cart-drawer");
    const modalOpen = modal && !modal.hidden;
    const drawerOpen = drawer && !drawer.hidden;
    document.body.style.overflow = modalOpen || drawerOpen ? "hidden" : "";
  }

  // ---------------------------------------------------------------------------
  // 2. UTILIDADES DE WHATSAPP E ICONOS SVG
  // ---------------------------------------------------------------------------
  const WA_ICON_SVG = `
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.81 14.13c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.65-3.06-1.32-5.06-4.42-5.21-4.63-.15-.21-1.24-1.65-1.24-3.15 0-1.5.78-2.24 1.06-2.54.28-.3.61-.38.81-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.25.6.86 2.1.94 2.25.08.15.13.33.03.54-.1.2-.15.33-.3.5-.15.18-.32.4-.46.53-.15.15-.31.32-.13.62.18.3.79 1.3 1.7 2.11 1.17 1.04 2.15 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.76-.89.96-1.19.2-.3.4-.25.68-.15.28.1 1.77.83 208.00 0z"/>
    </svg>
  `.replace("208.00 0z", "2.08.98.3.15.51.23.58.35.08.13.08.73-.17 1.42z");

  const CART_PLUS_ICON_SVG = `
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" d="M6 6h15l-1.5 9h-12zM6 6 5 3H2m7 17a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/>
    </svg>
  `;

  const CHECK_ICON_SVG = `
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
    </svg>
  `;

  const EYE_ICON_SVG = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/>
      <circle cx="12" cy="12" r="2.8" fill="none" stroke="currentColor" stroke-width="2"/>
    </svg>
  `;

  const TRASH_ICON_SVG = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>
  `;

  function formatWhatsAppVisible(numero) {
    const digits = String(numero || "").replace(/\D/g, "");
    if (!digits) return "Configurar número";
    const matchCo = digits.match(/^57(\d{3})(\d{3})(\d{4})$/);
    if (matchCo) {
      return `+57 ${matchCo[1]} ${matchCo[2]} ${matchCo[3]}`;
    }
    const matchGeneric = digits.match(/^(\d{1,3})(\d{3})(\d{3})(\d{4})$/);
    if (matchGeneric) {
      return `+${matchGeneric[1]} ${matchGeneric[2]} ${matchGeneric[3]} ${matchGeneric[4]}`;
    }
    return `+${digits}`;
  }

  function buildWhatsAppUrl(mensaje) {
    if (!WA_NUMBER) return "#";
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(mensaje)}`;
  }

  function buildMensajeGeneral() {
    if (typeof WA_CFG.mensajeGeneral === "string" && WA_CFG.mensajeGeneral.trim()) {
      return WA_CFG.mensajeGeneral.trim();
    }
    const nombre = CFG.nombre || "Pinos";
    return `Hola ${nombre}, me gustaría recibir información sobre sus pines.`;
  }

  function getEtiquetaVariante() {
    const catCfg = CFG.catalogo || {};
    return typeof catCfg.etiquetaVariante === "string" && catCfg.etiquetaVariante.trim()
      ? catCfg.etiquetaVariante.trim()
      : "Diseño";
  }

  function buildMensajeProducto(producto, textoPrecio, varianteActiva = null) {
    const prefijo =
      typeof WA_CFG.prefijoProducto === "string" && WA_CFG.prefijoProducto.trim()
        ? WA_CFG.prefijoProducto.trim()
        : `Hola ${CFG.nombre || "Pinos"}, me interesa el pin`.trim();
    const sufijo =
      typeof WA_CFG.sufijoProducto === "string" && WA_CFG.sufijoProducto.trim()
        ? WA_CFG.sufijoProducto.trim()
        : "¿Me confirmas disponibilidad y opciones de envío?";
    const detalles = [];
    if (producto.referencia) detalles.push(`Ref: ${producto.referencia}`);
    if (varianteActiva && varianteActiva.nombre) {
      detalles.push(`${getEtiquetaVariante()}: ${varianteActiva.nombre}`);
    }
    if (textoPrecio) detalles.push(`precio: ${textoPrecio}`);
    const metaTexto = detalles.length > 0 ? ` (${detalles.join(", ")})` : "";
    return `${prefijo} "${producto.nombre}"${metaTexto}. ${sufijo}`;
  }

  function getVariantesProducto(producto) {
    if (!producto || !Array.isArray(producto.variantes)) {
      return [];
    }

    return producto.variantes
      .map((variante) => {
        if (!variante || typeof variante !== "object") return null;
        const nombre = typeof variante.nombre === "string" ? variante.nombre.trim() : "";
        const hexCrudo = typeof variante.hex === "string" ? variante.hex.trim() : "";
        const hex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hexCrudo) ? hexCrudo : "";
        const imagenes = Array.isArray(variante.imagenes)
          ? variante.imagenes
              .filter((ruta) => typeof ruta === "string" && ruta.trim() !== "")
              .map((ruta) => ruta.trim())
          : [];
        if (!nombre || imagenes.length === 0) return null;
        return { nombre, hex, imagenes };
      })
      .filter(Boolean);
  }

  function getIndiceVarianteSeleccionada(producto) {
    const variantes = getVariantesProducto(producto);
    if (variantes.length === 0) return 0;
    const key = String(producto.id);
    const guardado = varianteSeleccionadaPorProducto.get(key);
    if (Number.isInteger(guardado) && guardado >= 0 && guardado < variantes.length) {
      return guardado;
    }
    return 0;
  }

  function getVarianteActiva(producto, indiceVariante = null) {
    const variantes = getVariantesProducto(producto);
    if (variantes.length === 0) return null;
    const idx =
      Number.isInteger(indiceVariante) && indiceVariante >= 0 && indiceVariante < variantes.length
        ? indiceVariante
        : getIndiceVarianteSeleccionada(producto);
    return variantes[idx] || variantes[0];
  }

  function getImagenesProducto(producto, indiceVariante = null) {
    const varianteActiva = getVarianteActiva(producto, indiceVariante);
    if (varianteActiva && varianteActiva.imagenes.length > 0) {
      return varianteActiva.imagenes;
    }

    if (producto && Array.isArray(producto.imagenes)) {
      const validas = producto.imagenes
        .filter((ruta) => typeof ruta === "string" && ruta.trim() !== "")
        .map((ruta) => ruta.trim());
      if (validas.length > 0) {
        return validas;
      }
    }

    if (
      producto &&
      typeof producto.imagen === "string" &&
      producto.imagen.trim() !== ""
    ) {
      return [producto.imagen.trim()];
    }

    return [];
  }

  function getPrecioNumericoProducto(producto) {
    const valor = producto ? producto.precio : null;
    if (typeof valor === "number" && Number.isFinite(valor) && valor > 0) {
      return valor;
    }
    if (typeof valor === "string") {
      const digits = Number(valor.replace(/[^\d]/g, ""));
      if (Number.isFinite(digits) && digits > 0) {
        return digits;
      }
    }
    return PRECIO_DETAL;
  }

  function getInfoPrecio(producto, varianteActiva = null) {
    const valor = producto ? producto.precio : null;
    const catCfg = CFG.catalogo || {};
    const textoConsultar =
      typeof catCfg.textoConsultarPrecio === "string" && catCfg.textoConsultarPrecio.trim()
        ? catCfg.textoConsultarPrecio.trim()
        : "Consultar precio";

    const variante =
      varianteActiva && typeof varianteActiva.nombre === "string" && varianteActiva.nombre.trim() !== ""
        ? varianteActiva
        : getVarianteActiva(producto);
    const textoVariante = variante ? `${getEtiquetaVariante()}: ${variante.nombre}` : "";

    if (typeof valor === "number") {
      if (Number.isFinite(valor) && valor > 0) {
        const formateado = formatCOPFull(valor);
        return {
          tienePrecio: true,
          valorNumerico: valor,
          textoPrecio: formateado,
          textoBotonWa: "Consultar por WhatsApp",
          mensajeWa: buildMensajeProducto(producto, formateado, variante),
        };
      }
    } else if (typeof valor === "string") {
      const limpio = valor.trim();
      const numeroPlano = Number(limpio.replace(/[.,$\s]/g, ""));
      if (limpio !== "" && limpio !== "0" && !(limpio.match(/^[\d.,$\s]+$/) && numeroPlano <= 0)) {
        return {
          tienePrecio: true,
          valorNumerico: Number.isFinite(numeroPlano) && numeroPlano > 0 ? numeroPlano : PRECIO_DETAL,
          textoPrecio: limpio,
          textoBotonWa: "Consultar por WhatsApp",
          mensajeWa: buildMensajeProducto(producto, limpio, variante),
        };
      }
    }

    return {
      tienePrecio: false,
      valorNumerico: PRECIO_DETAL,
      textoPrecio: textoConsultar,
      textoBotonWa: "Cotizar por WhatsApp",
      mensajeWa: textoVariante
        ? `Hola, me interesa cotizar: ${producto.nombre} (${textoVariante})`
        : `Hola, me interesa cotizar: ${producto.nombre}`,
    };
  }

  function initWhatsAppGeneralLinks() {
    const urlGeneral = buildWhatsAppUrl(buildMensajeGeneral());
    const numeroVisible = formatWhatsAppVisible(WA_NUMBER);

    document.querySelectorAll("[data-wa-general]").forEach((el) => {
      el.setAttribute("href", urlGeneral);
      if (el.classList.contains("wa-float")) {
        el.setAttribute("aria-label", `Escribir por WhatsApp al ${numeroVisible}`);
      }
    });

    document.querySelectorAll("[data-wa-display]").forEach((el) => {
      el.textContent = numeroVisible;
    });

    setTextBySelector("[data-config='wa-float-tooltip']", WA_CFG.textoFlotante);
    setTextBySelector("[data-config='wa-btn-nav']", WA_CFG.etiquetaBotonNav);
    setTextBySelector("[data-config='wa-btn-hero']", WA_CFG.etiquetaBotonHero);
  }

  // ---------------------------------------------------------------------------
  // 3. HIDRATACIÓN DE DATOS DEL NEGOCIO DESDE config.js
  // ---------------------------------------------------------------------------
  function renderLogoSlot(container, rutaLogo, nombreNegocio) {
    const monograma = getMonogram(nombreNegocio);
    const fallbackHtml = `<span class="brand__monogram" aria-hidden="true">${escapeHtml(monograma)}</span>`;
    const ruta = typeof rutaLogo === "string" ? rutaLogo.trim() : "";

    if (!ruta) {
      container.innerHTML = fallbackHtml;
      return;
    }

    const img = document.createElement("img");
    img.src = ruta;
    img.alt = `Logo ${nombreNegocio}`;
    img.className = "brand__logo";
    img.addEventListener("error", () => {
      container.innerHTML = fallbackHtml;
    });

    container.innerHTML = "";
    container.appendChild(img);
  }

  function getPillarIconSvg(tipo) {
    const iconos = {
      calidad: `<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3zm-2.8 9.2 2 2 4-4.2"/></svg>`,
      trayectoria: `<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M12 2l2.6 5.3 5.9.9-4.3 4.1 1 5.9L12 15.4 6.8 18.2l1-5.9-4.3-4.1 5.9-.9L12 2z"/></svg>`,
      envio: `<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5zM3 7.5V16.5L12 21l9-4.5V7.5M12 12v9"/></svg>`,
      atencion: `<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.5 8.5 0 1 1 16.1-3.8z"/></svg>`,
    };
    return iconos[tipo] || iconos.calidad;
  }

  function initNegocioConfig() {
    const nombre = CFG.nombre || "Pinos";
    const nombreCorto = CFG.nombreCorto || nombre;
    const eslogan = CFG.eslogan || "";
    const ciudad = CFG.ciudad || "";

    // Conserva el título SEO enriquecido si ya corresponde a la marca
    if (nombre && !document.title.toLowerCase().includes(nombre.toLowerCase())) {
      document.title = eslogan ? `${nombre} | ${eslogan}` : nombre;
    }

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && CFG.descripcionCorta) {
      metaDesc.setAttribute("content", CFG.descripcionCorta);
    }

    // Favicon personalizado si existe en config.js
    const rutaFavicon =
      CFG.logos && typeof CFG.logos.favicon === "string" ? CFG.logos.favicon.trim() : "";
    if (rutaFavicon) {
      document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach((link) => {
        link.setAttribute("href", rutaFavicon);
        if (rutaFavicon.endsWith(".svg")) {
          link.setAttribute("type", "image/svg+xml");
        } else {
          link.removeAttribute("type");
        }
      });
    }

    // Identidad en navbar y footer
    setTextBySelector("[data-config='brand-name']", nombreCorto);
    setTextBySelector("[data-config='brand-full-name']", nombre);
    setTextBySelector("[data-config='brand-tagline']", eslogan);
    setTextBySelector("[data-config='brand-description']", CFG.descripcionCorta);
    setTextBySelector("[data-config='brand-city']", ciudad);
    setTextBySelector("[data-config='footer-note']", CFG.piePaginaNota);

    document.querySelectorAll("[data-brand-link]").forEach((el) => {
      el.setAttribute("aria-label", `${nombre} — Inicio`);
    });

    const logoPrincipal = CFG.logos ? CFG.logos.principal : "";
    const logoClaro = CFG.logos && CFG.logos.claro ? CFG.logos.claro : logoPrincipal;

    document.querySelectorAll("[data-logo-slot='principal']").forEach((slot) => {
      renderLogoSlot(slot, logoPrincipal, nombre);
    });
    document.querySelectorAll("[data-logo-slot='footer']").forEach((slot) => {
      renderLogoSlot(slot, logoClaro, nombre);
    });

    // Hero
    const hero = CFG.hero || {};
    setTextBySelector("[data-config='hero-eyebrow']", hero.eyebrow);
    setTextBySelector("[data-config='hero-title']", hero.titulo);
    setTextBySelector("[data-config='hero-subtitle']", hero.subtitulo);
    setTextBySelector("[data-config='hero-primary-btn']", hero.botonPrimario);
    setTextBySelector("[data-config='hero-badge-label']", hero.insigniaEtiqueta);
    setTextBySelector("[data-config='hero-badge-title']", hero.insigniaTitulo);
    setTextBySelector(
      "[data-config='hero-art-seal']",
      `${nombreCorto.toUpperCase()}${ciudad ? " · " + ciudad.split(",")[0].toUpperCase() : ""}`
    );

    // Foto opcional del Hero
    const heroFrame = document.getElementById("hero-visual-frame");
    const rutaHeroImg =
      CFG.logos && typeof CFG.logos.heroImagen === "string" ? CFG.logos.heroImagen.trim() : "";
    if (heroFrame && rutaHeroImg) {
      const heroImg = document.createElement("img");
      heroImg.src = rutaHeroImg;
      heroImg.alt = `${nombre} — Imagen destacada`;
      heroImg.className = "hero-showcase__photo";
      heroImg.addEventListener("load", () => heroImg.classList.add("is-loaded"));
      heroImg.addEventListener("error", () => heroImg.remove());
      heroFrame.appendChild(heroImg);
    }

    // Estadísticas del Hero
    const statsContainer = document.getElementById("hero-stats");
    if (statsContainer && Array.isArray(hero.estadisticas) && hero.estadisticas.length > 0) {
      statsContainer.innerHTML = hero.estadisticas
        .map(
          (stat) => `
            <div class="hero__stat">
              <dt>${escapeHtml(stat.etiqueta)}</dt>
              <dd>${escapeHtml(stat.valor)}</dd>
            </div>
          `
        )
        .join("");
    }

    // Propuesta de valor
    const pv = CFG.propuestaValor || {};
    setTextBySelector("[data-config='pv-eyebrow']", pv.eyebrow);
    setTextBySelector("[data-config='pv-title']", pv.titulo);
    setTextBySelector("[data-config='pv-desc']", pv.descripcion);

    const pillarsContainer = document.getElementById("pillars-grid");
    if (pillarsContainer && Array.isArray(pv.pilares) && pv.pilares.length > 0) {
      pillarsContainer.innerHTML = pv.pilares
        .map(
          (pilar) => `
            <article class="pillar-card">
              <div class="pillar-card__icon" aria-hidden="true">
                ${getPillarIconSvg(pilar.icono)}
              </div>
              <h3 class="pillar-card__title">${escapeHtml(pilar.titulo)}</h3>
              <p class="pillar-card__text">${escapeHtml(pilar.texto)}</p>
            </article>
          `
        )
        .join("");
    }

    // Encabezado del catálogo
    const cat = CFG.catalogo || {};
    setTextBySelector("[data-config='catalog-eyebrow']", cat.eyebrow);
    setTextBySelector("[data-config='catalog-title']", cat.titulo);
    setTextBySelector("[data-config='catalog-desc']", cat.descripcion);

    // Banner de mayoreo en el catálogo
    const bannerEl = document.getElementById("wholesale-banner");
    const bannerTextEl = document.getElementById("wholesale-banner-text");
    if (bannerEl) {
      bannerEl.hidden = !MAYOREO_ACTIVO;
    }
    if (bannerTextEl && MAYOREO_ACTIVO) {
      bannerTextEl.textContent = `Detal: ${formatCOP(PRECIO_DETAL)} c/u · Mayoreo (desde ${MAYOREO_MIN} unidades): ${formatCOP(PRECIO_MAYOREO)} c/u`;
    }

    // Ubicación, dirección, horarios y entregas (soporta objeto o cadena simple)
    const ub = CFG.ubicacion || {};
    const dir = CFG.direccion || {};
    const hor = typeof CFG.horarios === "string"
      ? { completo: CFG.horarios, corto: CFG.horarios, etiquetaEstado: CFG.horarios }
      : CFG.horarios || {};
    const ent = typeof CFG.entregas === "string"
      ? { titulo: "Envíos Nacionales", descripcion: CFG.entregas }
      : CFG.entregas || {};
    const maps = CFG.googleMaps || {};

    setTextBySelector("[data-config='location-eyebrow']", ub.eyebrow);
    setTextBySelector("[data-config='location-title']", ub.titulo);
    setTextBySelector("[data-config='location-desc']", ub.descripcion);
    setTextBySelector("[data-config='location-map-btn']", ub.botonMapa);
    setTextBySelector("[data-config='location-wa-btn']", ub.botonWhatsapp);

    setTextBySelector("[data-config='address-full']", dir.completa);
    setTextBySelector("[data-config='address-short']", dir.corta || dir.completa);
    setTextBySelector("[data-config='schedule-full']", hor.completo);
    setTextBySelector("[data-config='schedule-short']", hor.corto || hor.completo);
    setTextBySelector("[data-config='schedule-status']", hor.etiquetaEstado);
    setTextBySelector("[data-config='delivery-title']", ent.titulo);
    setTextBySelector("[data-config='delivery-desc']", ent.descripcion);

    // Enlaces externos de Google Maps (auto-ocultables)
    const mapsUrl = typeof maps.url === "string" ? maps.url.trim() : "";
    document.querySelectorAll("[data-maps-link]").forEach((link) => {
      const parentLi = link.closest("li");
      if (mapsUrl) {
        link.setAttribute("href", mapsUrl);
        link.hidden = false;
        if (parentLi) parentLi.hidden = false;
      } else {
        link.hidden = true;
        if (parentLi) parentLi.hidden = true;
      }
    });

    // Ajustar jerarquía del botón de WhatsApp en ubicación cuando no hay mapa
    const locationWaCta = document.getElementById("location-wa-cta");
    if (locationWaCta) {
      locationWaCta.classList.toggle("btn--primary", !mapsUrl);
      locationWaCta.classList.toggle("btn--secondary", Boolean(mapsUrl));
    }

    // Mapa embebido (iframe): si está vacío, oculta la tarjeta y expande la info
    const mapFrameContainer = document.getElementById("location-map-frame");
    const mapCard = document.getElementById("location-map-card");
    const locationGrid = document.getElementById("location-grid");
    const embedUrl = typeof maps.embedUrl === "string" ? maps.embedUrl.trim() : "";
    if (mapFrameContainer) {
      if (embedUrl) {
        if (mapCard) mapCard.hidden = false;
        if (locationGrid) locationGrid.classList.remove("location-grid--no-map");
        mapFrameContainer.innerHTML = `
          <iframe
            title="Mapa de ubicación de ${escapeHtml(nombre)}"
            src="${escapeHtml(embedUrl)}"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            allowfullscreen
          ></iframe>
        `;
      } else {
        mapFrameContainer.innerHTML = "";
        if (mapCard) mapCard.hidden = true;
        if (locationGrid) locationGrid.classList.add("location-grid--no-map");
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 4. REDES SOCIALES AUTO-OCULTABLES DESDE config.js
  // ---------------------------------------------------------------------------
  function initRedesSociales() {
    const redes = typeof CFG.redesSociales === "object" && CFG.redesSociales ? CFG.redesSociales : {};
    const nombreMarca = CFG.nombre || "Pinos";
    let redesActivas = 0;

    setTextBySelector("[data-config='social-handle']", redes.nombreVisible || nombreMarca);

    document.querySelectorAll("[data-social]").forEach((link) => {
      const red = link.getAttribute("data-social");
      const url = red && typeof redes[red] === "string" ? redes[red].trim() : "";

      if (url) {
        link.hidden = false;
        link.setAttribute("href", url);
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", "noopener noreferrer");
        link.setAttribute("aria-label", `${red} oficial de ${nombreMarca}`);
        link.setAttribute("title", `${red} · ${nombreMarca}`);
        redesActivas += 1;
      } else {
        link.hidden = true;
      }
    });

    const socialSection = document.getElementById("footer-social-block");
    if (socialSection) {
      socialSection.hidden = redesActivas === 0;
    }

    const contactHeading = document.getElementById("footer-contact-heading");
    if (contactHeading) {
      contactHeading.textContent = redesActivas > 0 ? "Contacto y Redes" : "Contacto";
    }
  }

  // ---------------------------------------------------------------------------
  // 5. ILUSTRACIONES DE RESPALDO Y CARGA SEGURA DE IMÁGENES
  // ---------------------------------------------------------------------------
  function getPlaceholderSvg(tipo, referencia) {
    const figuras = {
      producto: `
        <g stroke="var(--placeholder-ink)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <rect x="134" y="84" width="132" height="128" rx="18" fill="var(--accent)" fill-opacity="0.14"/>
          <path d="M164 148 l22 -24 24 20 18 -18 20 22" stroke-width="2"/>
          <circle cx="176" cy="116" r="9" fill="var(--accent)" fill-opacity="0.28"/>
        </g>`,
      paquete: `
        <g stroke="var(--placeholder-ink)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="M126 112 L200 76 L274 112 L200 148 Z" fill="var(--accent)" fill-opacity="0.18"/>
          <path d="M126 112 V188 L200 224 V148" fill="var(--accent)" fill-opacity="0.1"/>
          <path d="M274 112 V188 L200 224 V148" fill="var(--accent)" fill-opacity="0.15"/>
        </g>`,
      servicio: `
        <g stroke="var(--placeholder-ink)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="200" cy="146" r="58" fill="var(--accent)" fill-opacity="0.14"/>
          <path d="M185 146 l10 10 22 -24" stroke-width="2.4"/>
        </g>`,
      estrella: `
        <g stroke="var(--placeholder-ink)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="M200 78 L218 122 L266 126 L230 158 L241 206 L200 181 L159 206 L170 158 L134 126 L182 122 Z" fill="var(--secondary)" fill-opacity="0.22"/>
          <circle cx="200" cy="148" r="14" stroke-opacity="0.5"/>
        </g>`,
    };

    const dibujo = figuras[tipo] || figuras.estrella;

    return `
      <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Imagen referencial ${escapeHtml(referencia || "")}">
        <rect x="16" y="16" width="368" height="268" rx="16" fill="none" stroke="var(--placeholder-ink)" stroke-opacity="0.16" stroke-width="1.5"/>
        ${dibujo}
      </svg>
    `;
  }

  function renderMediaContent(producto, modo, indiceImagen = 0, indiceVariante = null) {
    const placeholderHtml = `
      <div class="product-card__placeholder">
        ${getPlaceholderSvg(producto.placeholderTipo, producto.referencia)}
      </div>
    `;

    const varianteActiva = getVarianteActiva(producto, indiceVariante);
    const imagenes = getImagenesProducto(producto, indiceVariante);
    const rutaImagen = imagenes[indiceImagen] || imagenes[0] || "";
    if (!rutaImagen) {
      return `<div class="product-card__media-slot">${placeholderHtml}</div>`;
    }

    const esContain = modo !== "modal" && producto.ajuste === "contain";
    const imgClasses = esContain
      ? "product-card__img product-card__img--contain"
      : "product-card__img";

    const encuadre =
      modo === "modal" || esContain
        ? "center center"
        : typeof producto.encuadre === "string" && producto.encuadre.trim() !== ""
          ? producto.encuadre.trim()
          : "center center";

    const nombreConVariante = varianteActiva
      ? `${producto.nombre} (${varianteActiva.nombre})`
      : producto.nombre;

    const altTexto =
      imagenes.length > 1
        ? `${nombreConVariante} — Foto ${indiceImagen + 1} de ${imagenes.length}`
        : nombreConVariante;

    return `
      <div class="product-card__media-slot">
        ${placeholderHtml}
        <img
          src="${escapeHtml(rutaImagen)}"
          alt="${escapeHtml(altTexto)}"
          class="${imgClasses}"
          style="object-position: ${escapeHtml(encuadre)};"
          loading="${modo === "modal" ? "eager" : "lazy"}"
          ${modo === "modal" ? 'id="modal-main-img"' : ""}
          onload="this.classList.add('is-loaded'); this.parentElement.classList.add('has-photo');"
          onerror="this.remove()"
        />
      </div>
    `;
  }

  function getEspecificacionesEntries(producto) {
    if (producto.especificaciones && typeof producto.especificaciones === "object") {
      return Object.entries(producto.especificaciones).filter(
        ([key, val]) => key && val !== undefined && val !== null && String(val).trim() !== ""
      );
    }
    const entries = [];
    if (producto.material) entries.push(["Material", producto.material]);
    if (producto.dimensiones) entries.push(["Medidas", producto.dimensiones]);
    if (producto.acabado) entries.push(["Acabado", producto.acabado]);
    return entries;
  }

  // ---------------------------------------------------------------------------
  // 6. PRODUCTOS ACTIVOS, BÚSQUEDA Y FILTROS
  // ---------------------------------------------------------------------------
  function getProductosActivos() {
    return LISTA_PRODUCTOS.filter((item) => item && item.activo !== false);
  }

  function findProductoActivoById(productId) {
    return getProductosActivos().find((item) => String(item.id) === String(productId)) || null;
  }

  function normalizarTexto(texto) {
    return String(texto ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  function coincideBusqueda(producto, tokens) {
    if (!tokens.length) return true;
    const specsTexto = getEspecificacionesEntries(producto)
      .map(([clave, valor]) => `${clave} ${valor}`)
      .join(" ");
    const nombresVariantes = getVariantesProducto(producto)
      .map((variante) => variante.nombre)
      .join(" ");

    const textoBuscable = normalizarTexto(
      [
        producto.nombre,
        producto.categoria,
        producto.descripcion,
        specsTexto,
        producto.referencia,
        producto.destacado,
        nombresVariantes,
      ].join(" ")
    );

    return tokens.every((token) => textoBuscable.includes(token));
  }

  function actualizarBotonesFiltro() {
    const filterBar = document.getElementById("filter-bar");
    if (!filterBar) return;
    filterBar.querySelectorAll(".filter-btn").forEach((btn) => {
      const active = (btn.getAttribute("data-category") || "Todos") === categoriaActiva;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
  }

  function limpiarFiltrosCatalogo() {
    categoriaActiva = "Todos";
    terminoBusqueda = "";

    const searchInput = document.getElementById("catalog-search-input");
    const clearBtn = document.getElementById("catalog-search-clear");
    if (searchInput) searchInput.value = "";
    if (clearBtn) clearBtn.hidden = true;

    actualizarBotonesFiltro();
    renderCatalogo();
  }

  function renderCatalogo() {
    const grid = document.getElementById("catalog-grid");
    const countEl = document.getElementById("catalog-count");
    if (!grid) return;

    const catCfg = CFG.catalogo || {};
    const singular = catCfg.etiquetaSingular || "pin";
    const plural = catCfg.etiquetaPlural || "pines";
    const textoVacio =
      catCfg.textoVacio ||
      "Aún no hay pines registrados en esta categoría. Escríbenos por WhatsApp.";

    const activos = getProductosActivos();
    const consultaNormalizada = normalizarTexto(terminoBusqueda);
    const tokens = consultaNormalizada ? consultaNormalizada.split(/\s+/).filter(Boolean) : [];

    const filtrados = activos.filter((item) => {
      const pasaCategoria = categoriaActiva === "Todos" || item.categoria === categoriaActiva;
      if (!pasaCategoria) return false;
      return coincideBusqueda(item, tokens);
    });

    const hayFiltroActivo = categoriaActiva !== "Todos" || tokens.length > 0;

    if (countEl) {
      const etiqueta = filtrados.length === 1 ? singular : plural;
      countEl.textContent = hayFiltroActivo
        ? `Mostrando ${filtrados.length} de ${activos.length} ${activos.length === 1 ? singular : plural}`
        : `${filtrados.length} ${etiqueta} disponibles`;
    }

    if (filtrados.length === 0) {
      const tituloVacio =
        tokens.length > 0
          ? `No encontramos ${escapeHtml(plural)} con ese término`
          : `Sin ${escapeHtml(plural)} en esta categoría`;

      const detalleContexto =
        tokens.length > 0
          ? categoriaActiva !== "Todos"
            ? `No hay coincidencias para "${escapeHtml(terminoBusqueda.trim())}" dentro de ${escapeHtml(categoriaActiva)}.`
            : "Prueba con otra palabra clave o restablece los filtros para ver todos los pines."
          : escapeHtml(textoVacio);

      const botonRestablecer = hayFiltroActivo
        ? `<button type="button" class="btn btn--secondary" data-clear-filters>
            Restablecer filtros
          </button>`
        : "";

      grid.innerHTML = `
        <div class="catalog-empty" role="status">
          <span class="catalog-empty__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2" />
              <path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="m20 20-3.8-3.8" />
            </svg>
          </span>
          <h3 class="catalog-empty__title">${tituloVacio}</h3>
          <p class="catalog-empty__text">${detalleContexto}</p>
          ${botonRestablecer}
        </div>
      `;
      return;
    }

    const etiquetaVariante = getEtiquetaVariante();

    grid.innerHTML = filtrados
      .map((producto) => {
        const variantes = getVariantesProducto(producto);
        const tieneSelectorVariantes = variantes.length >= 2;
        const indiceVariante = getIndiceVarianteSeleccionada(producto);
        const varianteActiva = getVarianteActiva(producto, indiceVariante);
        const imagenes = getImagenesProducto(producto, indiceVariante);
        const infoPrecio = getInfoPrecio(producto, varianteActiva);

        const precioHtml = infoPrecio.tienePrecio
          ? `<span class="product-card__price">${escapeHtml(formatCOP(infoPrecio.valorNumerico))}</span>`
          : `<span class="product-card__price product-card__price--consult">${escapeHtml(infoPrecio.textoPrecio)}</span>`;

        const mayoreoHintHtml = MAYOREO_ACTIVO
          ? `<span class="product-card__wholesale-hint">${escapeHtml(formatCOP(PRECIO_MAYOREO))} x${MAYOREO_MIN}+</span>`
          : "";

        const photoCountHtml = `<span class="product-card__photo-count" data-card-photo-count aria-label="1 de ${imagenes.length} fotos"${imagenes.length > 1 ? "" : " hidden"}>1/${imagenes.length}</span>`;

        const variantesHtml = tieneSelectorVariantes
          ? `
            <div class="variant-picker variant-picker--card" role="group" aria-label="Opciones de ${escapeHtml(etiquetaVariante)} para ${escapeHtml(producto.nombre)}">
              <div class="variant-picker__swatches">
                ${variantes
                  .map(
                    (variante, idx) => `
                      <button
                        type="button"
                        class="variant-swatch${idx === indiceVariante ? " is-active" : ""}"
                        data-card-variant="${idx}"
                        data-product-id="${escapeHtml(producto.id)}"
                        ${variante.hex ? `style="--swatch-color: ${escapeHtml(variante.hex)};"` : ""}
                        aria-label="Seleccionar ${escapeHtml(etiquetaVariante.toLowerCase())} ${escapeHtml(variante.nombre)}"
                        aria-pressed="${idx === indiceVariante ? "true" : "false"}"
                        title="${escapeHtml(variante.nombre)}"
                      ></button>
                    `
                  )
                  .join("")}
              </div>
              <span class="variant-picker__label" data-card-variant-label>${escapeHtml(varianteActiva.nombre)}</span>
            </div>
          `
          : "";

        return `
          <article class="product-card" data-product-id="${escapeHtml(producto.id)}">
            <div class="product-card__media" data-open-modal="${escapeHtml(producto.id)}" role="button" tabindex="0" aria-label="Ver detalles de ${escapeHtml(producto.nombre)}">
              <div class="product-card__media-frame" data-card-media-frame>
                ${renderMediaContent(producto, "card", 0, indiceVariante)}
              </div>
              <div class="product-card__badges">
                ${producto.destacado ? `<span class="badge">${escapeHtml(producto.destacado)}</span>` : "<span></span>"}
                ${producto.referencia ? `<span class="badge badge--ref">${escapeHtml(producto.referencia)}</span>` : ""}
              </div>
              ${photoCountHtml}
              <span class="product-card__zoom-hint">Ver pin</span>
            </div>

            <div class="product-card__body">
              <span class="product-card__category">${escapeHtml(producto.categoria)}</span>
              <h3 class="product-card__title" data-open-modal="${escapeHtml(producto.id)}">${escapeHtml(producto.nombre)}</h3>
              ${variantesHtml}
              <p class="product-card__desc">${escapeHtml(producto.descripcion)}</p>

              <div class="product-card__price-row">
                ${precioHtml}
                ${mayoreoHintHtml}
              </div>

              <div class="product-card__actions">
                <button
                  type="button"
                  class="btn btn--primary product-card__add-btn"
                  data-add-to-cart="${escapeHtml(producto.id)}"
                  aria-label="Agregar ${escapeHtml(producto.nombre)} al carrito"
                >
                  ${CART_PLUS_ICON_SVG}
                  <span>Agregar al carrito</span>
                </button>
                <button
                  type="button"
                  class="product-card__detail-btn"
                  data-open-modal="${escapeHtml(producto.id)}"
                  aria-label="Ver detalles de ${escapeHtml(producto.nombre)}"
                  title="Ver detalles"
                >
                  ${EYE_ICON_SVG}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function actualizarVarianteEnTarjeta(productId, nuevoIndice) {
    const producto = findProductoActivoById(productId);
    if (!producto) return;

    const variantes = getVariantesProducto(producto);
    if (variantes.length < 2) return;

    const indiceSeguro = Math.max(0, Math.min(nuevoIndice, variantes.length - 1));
    varianteSeleccionadaPorProducto.set(String(producto.id), indiceSeguro);

    const card = Array.from(document.querySelectorAll(".product-card")).find(
      (el) => el.getAttribute("data-product-id") === String(producto.id)
    );
    if (!card) return;

    const varianteActiva = variantes[indiceSeguro];
    const imagenes = varianteActiva.imagenes;

    const mediaFrame = card.querySelector("[data-card-media-frame]");
    if (mediaFrame) {
      mediaFrame.innerHTML = renderMediaContent(producto, "card", 0, indiceSeguro);
    }

    const photoCountEl = card.querySelector("[data-card-photo-count]");
    if (photoCountEl) {
      if (imagenes.length > 1) {
        photoCountEl.hidden = false;
        photoCountEl.textContent = `1/${imagenes.length}`;
        photoCountEl.setAttribute("aria-label", `1 de ${imagenes.length} fotos`);
      } else {
        photoCountEl.hidden = true;
      }
    }

    const labelEl = card.querySelector("[data-card-variant-label]");
    if (labelEl) {
      labelEl.textContent = varianteActiva.nombre;
    }

    card.querySelectorAll("[data-card-variant]").forEach((btn) => {
      const activa = Number(btn.getAttribute("data-card-variant")) === indiceSeguro;
      btn.classList.toggle("is-active", activa);
      btn.setAttribute("aria-pressed", activa ? "true" : "false");
    });
  }

  function initSelectorVariantesTarjetas() {
    const grid = document.getElementById("catalog-grid");
    if (!grid) return;

    grid.addEventListener("click", (event) => {
      const swatchBtn = event.target.closest("[data-card-variant]");
      if (!swatchBtn) return;

      event.preventDefault();
      event.stopPropagation();

      const productId = swatchBtn.getAttribute("data-product-id");
      const nuevoIndice = Number(swatchBtn.getAttribute("data-card-variant"));
      if (productId && Number.isInteger(nuevoIndice)) {
        actualizarVarianteEnTarjeta(productId, nuevoIndice);
      }
    });
  }

  function initFiltros() {
    const filterBar = document.getElementById("filter-bar");
    if (!filterBar) return;

    const categoriasDisponibles = [];
    getProductosActivos().forEach((item) => {
      const cat = typeof item.categoria === "string" ? item.categoria.trim() : "";
      if (cat && !categoriasDisponibles.includes(cat)) {
        categoriasDisponibles.push(cat);
      }
    });

    const botones = ["Todos", ...categoriasDisponibles];

    filterBar.innerHTML = botones
      .map((categoria) => {
        const activa = categoria === categoriaActiva;
        return `
          <button
            type="button"
            class="filter-btn${activa ? " is-active" : ""}"
            role="tab"
            aria-selected="${activa ? "true" : "false"}"
            data-category="${escapeHtml(categoria)}"
          >
            ${escapeHtml(categoria)}
          </button>
        `;
      })
      .join("");

    filterBar.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        categoriaActiva = btn.getAttribute("data-category") || "Todos";
        actualizarBotonesFiltro();
        renderCatalogo();
      });
    });
  }

  function initBuscador() {
    const searchInput = document.getElementById("catalog-search-input");
    const clearBtn = document.getElementById("catalog-search-clear");
    const grid = document.getElementById("catalog-grid");

    if (searchInput) {
      const syncSearch = () => {
        terminoBusqueda = searchInput.value;
        if (clearBtn) {
          clearBtn.hidden = terminoBusqueda.length === 0;
        }
        renderCatalogo();
      };

      searchInput.addEventListener("input", syncSearch);

      searchInput.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && searchInput.value !== "") {
          event.preventDefault();
          searchInput.value = "";
          syncSearch();
        }
      });

      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          searchInput.value = "";
          syncSearch();
          searchInput.focus();
        });
      }
    }

    if (grid) {
      grid.addEventListener("click", (event) => {
        const clearFiltersTrigger = event.target.closest("[data-clear-filters]");
        if (clearFiltersTrigger) {
          limpiarFiltrosCatalogo();
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 7. CARRITO DE COMPRAS CON DESCUENTO MAYORISTA AUTOMÁTICO + WHATSAPP
  // ---------------------------------------------------------------------------
  function buildCartItemKey(productId, variantName) {
    return variantName ? `${productId}::${variantName}` : `${productId}`;
  }

  function cargarCarritoDesdeStorage() {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      return parsed
        .map((entry) => {
          if (!entry || typeof entry !== "object") return null;
          const producto = findProductoActivoById(entry.productId);
          if (!producto) return null;
          const cantidad = Math.max(1, Math.min(99, parseInt(entry.cantidad, 10) || 1));
          const variantes = getVariantesProducto(producto);
          let variantIndex = null;
          let variantName = "";

          if (variantes.length > 0) {
            const idx =
              Number.isInteger(entry.variantIndex) &&
              entry.variantIndex >= 0 &&
              entry.variantIndex < variantes.length
                ? entry.variantIndex
                : 0;
            variantIndex = idx;
            variantName = variantes[idx].nombre;
          }

          return {
            key: buildCartItemKey(producto.id, variantName),
            productId: producto.id,
            variantIndex,
            variantName,
            cantidad,
          };
        })
        .filter(Boolean);
    } catch (_err) {
      return [];
    }
  }

  function guardarCarritoEnStorage() {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(carrito));
    } catch (_err) {
      // Ignora si el navegador restringe localStorage
    }
  }

  function calcularResumenCarrito() {
    const itemsValidos = [];
    let totalUnidades = 0;

    carrito.forEach((entry) => {
      const producto = findProductoActivoById(entry.productId);
      if (!producto) return;
      const variante =
        entry.variantIndex !== null ? getVarianteActiva(producto, entry.variantIndex) : null;
      const imagenes = getImagenesProducto(producto, entry.variantIndex);
      const precioDetalUnit = getPrecioNumericoProducto(producto);
      const cantidad = Math.max(1, entry.cantidad);
      totalUnidades += cantidad;

      itemsValidos.push({
        key: entry.key,
        producto,
        variante,
        imagen: imagenes[0] || "",
        cantidad,
        precioDetalUnit,
      });
    });

    const esMayoreo = MAYOREO_ACTIVO && totalUnidades >= MAYOREO_MIN;
    let totalDetal = 0;
    let totalFinal = 0;

    const items = itemsValidos.map((item) => {
      const precioUnitario = esMayoreo ? PRECIO_MAYOREO : item.precioDetalUnit;
      const subtotalDetal = item.precioDetalUnit * item.cantidad;
      const subtotal = precioUnitario * item.cantidad;
      totalDetal += subtotalDetal;
      totalFinal += subtotal;
      return {
        ...item,
        precioUnitario,
        subtotalDetal,
        subtotal,
      };
    });

    const ahorro = Math.max(0, totalDetal - totalFinal);
    const faltanParaMayoreo = MAYOREO_ACTIVO ? Math.max(0, MAYOREO_MIN - totalUnidades) : 0;

    return {
      items,
      totalUnidades,
      esMayoreo,
      totalDetal,
      totalFinal,
      ahorro,
      faltanParaMayoreo,
    };
  }

  function buildMensajePedidoCarrito(resumen) {
    const nombreNegocio = CFG.nombre || "Pinos";
    const etiquetaVariante = getEtiquetaVariante();
    const lineas = resumen.items.map((item) => {
      const meta = [];
      if (item.producto.referencia) meta.push(`Ref. ${item.producto.referencia}`);
      if (item.variante && item.variante.nombre) {
        meta.push(`${etiquetaVariante}: ${item.variante.nombre}`);
      }
      const detalle = meta.length > 0 ? ` (${meta.join(" · ")})` : "";
      return `• ${item.cantidad}x ${item.producto.nombre}${detalle} — ${formatCOPFull(item.subtotal)}`;
    });

    const etiquetaUnidades = resumen.totalUnidades === 1 ? "pin" : "pines";
    const lineaTarifa = resumen.esMayoreo
      ? `Tarifa aplicada: Mayoreo (${formatCOP(PRECIO_MAYOREO)} c/u · Ahorro: ${formatCOPFull(resumen.ahorro)})`
      : `Tarifa aplicada: Detal (${formatCOP(PRECIO_DETAL)} c/u)`;

    return [
      `Hola ${nombreNegocio}, quiero realizar el siguiente pedido desde la página web:`,
      "",
      ...lineas,
      "",
      `Total unidades: ${resumen.totalUnidades} ${etiquetaUnidades}`,
      lineaTarifa,
      `Total final: ${formatCOPFull(resumen.totalFinal)}`,
      "",
      "¿Me confirmas disponibilidad y opciones de envío?",
    ].join("\n");
  }

  function animarContadoresCarrito() {
    document.querySelectorAll("[data-cart-count]").forEach((badge) => {
      badge.classList.remove("is-popping");
      void badge.offsetWidth;
      badge.classList.add("is-popping");
    });
  }

  function mostrarToastCarrito(texto) {
    const toast = document.getElementById("cart-toast");
    const toastText = document.getElementById("cart-toast-text");
    if (!toast || !toastText) return;

    toastText.textContent = texto;
    toast.hidden = false;

    if (toastTimeoutId) {
      window.clearTimeout(toastTimeoutId);
    }
    toastTimeoutId = window.setTimeout(() => {
      toast.hidden = true;
    }, 3200);
  }

  function agregarAlCarrito(productId, cantidad = 1, indiceVarianteExplicito = null) {
    const producto = findProductoActivoById(productId);
    if (!producto) return;

    const cantSegura = Math.max(1, Math.min(99, parseInt(cantidad, 10) || 1));
    const variantes = getVariantesProducto(producto);
    let variantIndex = null;
    let variantName = "";

    if (variantes.length > 0) {
      const idx =
        Number.isInteger(indiceVarianteExplicito) &&
        indiceVarianteExplicito >= 0 &&
        indiceVarianteExplicito < variantes.length
          ? indiceVarianteExplicito
          : getIndiceVarianteSeleccionada(producto);
      variantIndex = idx;
      variantName = variantes[idx].nombre;
    }

    const key = buildCartItemKey(producto.id, variantName);
    const existente = carrito.find((item) => item.key === key);

    if (existente) {
      existente.cantidad = Math.min(99, existente.cantidad + cantSegura);
    } else {
      carrito.push({
        key,
        productId: producto.id,
        variantIndex,
        variantName,
        cantidad: cantSegura,
      });
    }

    guardarCarritoEnStorage();
    renderCarrito();
    animarContadoresCarrito();

    const resumen = calcularResumenCarrito();
    if (resumen.esMayoreo && resumen.totalUnidades - cantSegura < MAYOREO_MIN) {
      mostrarToastCarrito(
        `¡Mayoreo activado! Todos tus pines bajaron a ${formatCOP(PRECIO_MAYOREO)} c/u`
      );
    } else {
      mostrarToastCarrito(
        cantSegura > 1
          ? `Agregaste ${cantSegura}× ${producto.nombre}`
          : `Agregado: ${producto.nombre}`
      );
    }
  }

  function actualizarCantidadCarrito(itemKey, delta) {
    const idx = carrito.findIndex((item) => item.key === itemKey);
    if (idx === -1) return;

    const nuevaCantidad = carrito[idx].cantidad + delta;
    if (nuevaCantidad <= 0) {
      carrito.splice(idx, 1);
    } else {
      carrito[idx].cantidad = Math.min(99, nuevaCantidad);
    }

    guardarCarritoEnStorage();
    renderCarrito();
  }

  function eliminarItemCarrito(itemKey) {
    carrito = carrito.filter((item) => item.key !== itemKey);
    guardarCarritoEnStorage();
    renderCarrito();
  }

  function vaciarCarrito() {
    carrito = [];
    guardarCarritoEnStorage();
    renderCarrito();
  }

  function renderCarrito() {
    const resumen = calcularResumenCarrito();
    const etiquetaUnidad = resumen.totalUnidades === 1 ? "pin" : "pines";

    // Contadores en navbar y botón flotante móvil
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = String(resumen.totalUnidades);
    });

    const floatTotalEl = document.getElementById("cart-float-total");
    const floatLabelEl = document.getElementById("cart-float-label");
    if (floatTotalEl) {
      floatTotalEl.textContent = formatCOP(resumen.totalFinal);
    }
    if (floatLabelEl) {
      floatLabelEl.textContent = resumen.esMayoreo ? "Mayoreo activo" : "Tu carrito";
    }

    // Banner de mayoreo en la sección del catálogo
    const bannerEl = document.getElementById("wholesale-banner");
    const bannerStatusEl = document.getElementById("wholesale-banner-status");
    if (bannerEl && bannerStatusEl && MAYOREO_ACTIVO) {
      bannerEl.classList.toggle("is-unlocked", resumen.esMayoreo);
      if (resumen.totalUnidades === 0) {
        bannerStatusEl.textContent = "Pines surtidos aplican";
      } else if (resumen.esMayoreo) {
        bannerStatusEl.textContent = `¡Mayoreo activo! (${formatCOP(PRECIO_MAYOREO)} c/u)`;
      } else {
        const faltan = resumen.faltanParaMayoreo;
        bannerStatusEl.textContent = `Te ${faltan === 1 ? "falta 1 pin" : `faltan ${faltan} pines`} para mayoreo`;
      }
    }

    // Subtítulo del drawer
    const subtitleEl = document.getElementById("cart-drawer-subtitle");
    if (subtitleEl) {
      subtitleEl.textContent = `${resumen.totalUnidades} ${etiquetaUnidad} seleccionados`;
    }

    // Bloque inteligente de mayoreo en el drawer
    const wholesaleBox = document.getElementById("cart-wholesale-box");
    if (wholesaleBox) {
      if (!MAYOREO_ACTIVO || resumen.totalUnidades === 0) {
        wholesaleBox.innerHTML = "";
      } else if (resumen.esMayoreo) {
        wholesaleBox.innerHTML = `
          <div class="wholesale-meter wholesale-meter--unlocked" role="status">
            <span class="wholesale-meter__badge">
              ${CHECK_ICON_SVG}
              ¡Precio al por mayor activado! (${escapeHtml(formatCOP(PRECIO_MAYOREO))} c/u)
            </span>
            <p class="wholesale-meter__savings">
              Ahorras ${escapeHtml(formatCOPFull(resumen.ahorro))} en este pedido
            </p>
            <div class="wholesale-meter__bar" aria-hidden="true">
              <div class="wholesale-meter__fill" style="width: 100%;"></div>
            </div>
          </div>
        `;
      } else {
        const porcentaje = Math.min(100, Math.round((resumen.totalUnidades / MAYOREO_MIN) * 100));
        const faltan = resumen.faltanParaMayoreo;
        const palabraPin = faltan === 1 ? "pin" : "pines";
        wholesaleBox.innerHTML = `
          <div class="wholesale-meter" role="status">
            <p class="wholesale-meter__msg">
              ¡Agrega <strong>${faltan} ${palabraPin} más</strong> y lleva todos a <strong>${escapeHtml(formatCOP(PRECIO_MAYOREO))} c/u</strong> (precio mayorista)!
            </p>
            <div class="wholesale-meter__bar" aria-hidden="true">
              <div class="wholesale-meter__fill" style="width: ${porcentaje}%;"></div>
            </div>
          </div>
        `;
      }
    }

    // Lista de ítems
    const itemsListEl = document.getElementById("cart-items-list");
    const footerEl = document.getElementById("cart-drawer-footer");
    if (!itemsListEl || !footerEl) return;

    if (resumen.items.length === 0) {
      itemsListEl.innerHTML = `
        <div class="cart-empty">
          <span class="cart-empty__icon" aria-hidden="true">
            ${CART_PLUS_ICON_SVG}
          </span>
          <h3 class="cart-empty__title">Tu carrito está vacío</h3>
          <p class="cart-empty__text">
            Agrega tus pines favoritos. Desde ${MAYOREO_MIN} unidades surtidas todos bajan a ${escapeHtml(formatCOP(PRECIO_MAYOREO))} c/u.
          </p>
          <a href="#catalogo" class="btn btn--primary" data-cart-close>Explorar pines</a>
        </div>
      `;
      footerEl.innerHTML = "";
      return;
    }

    const etiquetaVariante = getEtiquetaVariante();

    itemsListEl.innerHTML = resumen.items
      .map((item) => {
        const thumbHtml = item.imagen
          ? `<img src="${escapeHtml(item.imagen)}" alt="${escapeHtml(item.producto.nombre)}" loading="lazy" />`
          : `<span class="brand__monogram">${escapeHtml(getMonogram(item.producto.nombre))}</span>`;

        const variantHtml = item.variante
          ? `<span class="cart-item__variant-pill">${escapeHtml(etiquetaVariante)}: ${escapeHtml(item.variante.nombre)}</span>`
          : "";

        const unitPriceHtml = resumen.esMayoreo
          ? `<span class="cart-item__unit">
              <span class="cart-item__unit-old">${escapeHtml(formatCOP(item.precioDetalUnit))}</span>
              <span class="cart-item__unit-promo">${escapeHtml(formatCOP(item.precioUnitario))} c/u</span>
            </span>`
          : `<span class="cart-item__unit">${escapeHtml(formatCOP(item.precioUnitario))} c/u</span>`;

        return `
          <div class="cart-item" data-cart-key="${escapeHtml(item.key)}">
            <div class="cart-item__thumb">${thumbHtml}</div>
            <div class="cart-item__info">
              <div class="cart-item__top">
                <h3 class="cart-item__name">${escapeHtml(item.producto.nombre)}</h3>
                <button
                  type="button"
                  class="cart-item__remove"
                  data-cart-remove="${escapeHtml(item.key)}"
                  aria-label="Eliminar ${escapeHtml(item.producto.nombre)} del carrito"
                  title="Eliminar"
                >
                  ${TRASH_ICON_SVG}
                </button>
              </div>
              <div class="cart-item__meta">
                ${item.producto.referencia ? `<span>Ref. ${escapeHtml(item.producto.referencia)}</span>` : ""}
                ${variantHtml}
              </div>
              <div class="cart-item__bottom">
                <div class="cart-item__stepper" role="group" aria-label="Cantidad de ${escapeHtml(item.producto.nombre)}">
                  <button
                    type="button"
                    class="cart-item__qty-btn"
                    data-cart-dec="${escapeHtml(item.key)}"
                    aria-label="Restar una unidad"
                  >&minus;</button>
                  <span class="cart-item__qty" aria-live="polite">${item.cantidad}</span>
                  <button
                    type="button"
                    class="cart-item__qty-btn"
                    data-cart-inc="${escapeHtml(item.key)}"
                    aria-label="Sumar una unidad"
                  >+</button>
                </div>
                <div class="cart-item__prices">
                  ${unitPriceHtml}
                  <strong class="cart-item__subtotal">${escapeHtml(formatCOP(item.subtotal))}</strong>
                </div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    // Resumen y CTA de WhatsApp
    const waPedidoUrl = buildWhatsAppUrl(buildMensajePedidoCarrito(resumen));
    const tierBadge = resumen.esMayoreo
      ? `<span class="cart-summary-tier cart-summary-tier--mayoreo">Mayoreo · ${escapeHtml(formatCOP(PRECIO_MAYOREO))} c/u</span>`
      : `<span class="cart-summary-tier">Detal · ${escapeHtml(formatCOP(PRECIO_DETAL))} c/u</span>`;

    const ahorroRow = resumen.esMayoreo
      ? `<div class="cart-summary-row cart-summary-row--savings">
          <span>Ahorro mayorista</span>
          <span>-${escapeHtml(formatCOPFull(resumen.ahorro))}</span>
        </div>`
      : "";

    footerEl.innerHTML = `
      <div class="cart-summary-row">
        <span>Tarifa (${resumen.totalUnidades} ${etiquetaUnidad})</span>
        ${tierBadge}
      </div>
      ${ahorroRow}
      <div class="cart-summary-row cart-summary-row--total">
        <span>Total final</span>
        <span id="cart-total-final">${escapeHtml(formatCOPFull(resumen.totalFinal))}</span>
      </div>
      <a
        href="${waPedidoUrl}"
        id="cart-checkout-wa"
        class="btn btn--accent cart-checkout-btn"
        target="_blank"
        rel="noopener noreferrer"
      >
        ${WA_ICON_SVG}
        <span>Enviar pedido por WhatsApp</span>
      </a>
      <button type="button" class="cart-clear-btn" data-cart-clear>
        Vaciar carrito
      </button>
    `;
  }

  function openCartDrawer() {
    const drawer = document.getElementById("cart-drawer");
    const navBtn = document.getElementById("cart-nav-btn");
    const toast = document.getElementById("cart-toast");
    if (!drawer) return;

    if (toast) toast.hidden = true;
    renderCarrito();
    drawer.hidden = false;
    drawer.setAttribute("aria-hidden", "false");
    if (navBtn) navBtn.setAttribute("aria-expanded", "true");
    syncBodyScrollLock();
  }

  function closeCartDrawer() {
    const drawer = document.getElementById("cart-drawer");
    const navBtn = document.getElementById("cart-nav-btn");
    if (!drawer) return;

    drawer.hidden = true;
    drawer.setAttribute("aria-hidden", "true");
    if (navBtn) navBtn.setAttribute("aria-expanded", "false");
    syncBodyScrollLock();
  }

  function initCarrito() {
    carrito = cargarCarritoDesdeStorage();
    renderCarrito();

    // Botones de apertura de carrito (navbar, flotante móvil, banner, toast)
    document.addEventListener("click", (event) => {
      const openTrigger = event.target.closest("[data-open-cart]");
      if (openTrigger) {
        event.preventDefault();
        openCartDrawer();
        return;
      }

      const closeTrigger = event.target.closest("[data-cart-close]");
      if (closeTrigger) {
        closeCartDrawer();
        return;
      }

      // Agregar desde tarjetas del catálogo
      const addBtn = event.target.closest("[data-add-to-cart]");
      if (addBtn) {
        event.preventDefault();
        event.stopPropagation();
        const productId = addBtn.getAttribute("data-add-to-cart");
        if (productId) {
          agregarAlCarrito(productId, 1);

          // Feedback visual rápido en el botón de la tarjeta
          if (!addBtn.dataset.originalHtml) {
            addBtn.dataset.originalHtml = addBtn.innerHTML;
          }
          addBtn.classList.add("is-added");
          addBtn.innerHTML = `${CHECK_ICON_SVG}<span>¡Agregado!</span>`;
          window.clearTimeout(Number(addBtn.dataset.timerId || 0));
          const tid = window.setTimeout(() => {
            addBtn.classList.remove("is-added");
            if (addBtn.dataset.originalHtml) {
              addBtn.innerHTML = addBtn.dataset.originalHtml;
            }
          }, 900);
          addBtn.dataset.timerId = String(tid);
        }
      }
    });

    // Eventos dentro del drawer (sumar, restar, eliminar, vaciar)
    const drawer = document.getElementById("cart-drawer");
    if (drawer) {
      drawer.addEventListener("click", (event) => {
        const incBtn = event.target.closest("[data-cart-inc]");
        if (incBtn) {
          actualizarCantidadCarrito(incBtn.getAttribute("data-cart-inc"), 1);
          return;
        }
        const decBtn = event.target.closest("[data-cart-dec]");
        if (decBtn) {
          actualizarCantidadCarrito(decBtn.getAttribute("data-cart-dec"), -1);
          return;
        }
        const removeBtn = event.target.closest("[data-cart-remove]");
        if (removeBtn) {
          eliminarItemCarrito(removeBtn.getAttribute("data-cart-remove"));
          return;
        }
        const clearBtn = event.target.closest("[data-cart-clear]");
        if (clearBtn) {
          vaciarCarrito();
        }
      });
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && drawer && !drawer.hidden) {
        closeCartDrawer();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 8. MODAL DE FICHA DETALLADA CON GALERÍA, VARIANTES Y SELECTOR DE CANTIDAD
  // ---------------------------------------------------------------------------
  function initModal() {
    const modal = document.getElementById("product-modal");
    const modalBody = document.getElementById("modal-body");
    const grid = document.getElementById("catalog-grid");
    if (!modal || !modalBody || !grid) return;

    const notaModal =
      (CFG.entregas && typeof CFG.entregas === "object" && CFG.entregas.notaModal) ||
      `Detal ${formatCOP(PRECIO_DETAL)} c/u · Mayoreo desde ${MAYOREO_MIN} unidades surtidas a ${formatCOP(PRECIO_MAYOREO)} c/u.`;

    let galeriaEstado = {
      producto: null,
      variantes: [],
      indiceVariante: 0,
      imagenes: [],
      indice: 0,
      cantidad: 1,
    };

    function renderGaleriaModalHtml(producto, imagenes, indiceVariante) {
      const tieneMultiples = imagenes.length > 1;
      const varianteActiva = getVarianteActiva(producto, indiceVariante);
      const etiquetaAlt = varianteActiva
        ? `${producto.nombre} (${varianteActiva.nombre})`
        : producto.nombre;

      const controlesHtml = tieneMultiples
        ? `
          <button type="button" class="modal__nav modal__nav--prev" data-gallery-prev aria-label="Foto anterior">
            <span aria-hidden="true">&#8249;</span>
          </button>
          <button type="button" class="modal__nav modal__nav--next" data-gallery-next aria-label="Foto siguiente">
            <span aria-hidden="true">&#8250;</span>
          </button>
          <span class="modal__counter" id="modal-gallery-counter" aria-live="polite">1/${imagenes.length}</span>
        `
        : "";

      const miniaturasHtml = tieneMultiples
        ? `
          <div class="modal__thumbs" role="list" aria-label="Miniaturas de ${escapeHtml(etiquetaAlt)}">
            ${imagenes
              .map(
                (ruta, idx) => `
                  <button
                    type="button"
                    class="modal__thumb${idx === 0 ? " is-active" : ""}"
                    data-gallery-index="${idx}"
                    aria-label="Ver foto ${idx + 1} de ${imagenes.length}"
                    aria-current="${idx === 0 ? "true" : "false"}"
                  >
                    <img
                      src="${escapeHtml(ruta)}"
                      alt="${escapeHtml(etiquetaAlt)} — Miniatura ${idx + 1}"
                      loading="lazy"
                      onerror="this.parentElement.style.display='none'"
                    />
                  </button>
                `
              )
              .join("")}
          </div>
        `
        : "";

      return `
        <div class="modal__stage">
          <div class="modal__media" id="modal-stage-media">
            ${renderMediaContent(producto, "modal", 0, indiceVariante)}
          </div>
          ${controlesHtml}
        </div>
        ${miniaturasHtml}
      `;
    }

    function actualizarImagenModal(nuevoIndice) {
      const { producto, imagenes, indiceVariante } = galeriaEstado;
      if (!producto || imagenes.length === 0) return;

      const total = imagenes.length;
      const indiceSeguro = ((nuevoIndice % total) + total) % total;
      galeriaEstado.indice = indiceSeguro;

      const stageMedia = modalBody.querySelector("#modal-stage-media");
      if (stageMedia) {
        stageMedia.innerHTML = renderMediaContent(producto, "modal", indiceSeguro, indiceVariante);
      }

      const counterEl = modalBody.querySelector("#modal-gallery-counter");
      if (counterEl) {
        counterEl.textContent = `${indiceSeguro + 1}/${total}`;
      }

      modalBody.querySelectorAll(".modal__thumb").forEach((thumbBtn, idx) => {
        const activa = idx === indiceSeguro;
        thumbBtn.classList.toggle("is-active", activa);
        thumbBtn.setAttribute("aria-current", activa ? "true" : "false");
        if (activa) {
          thumbBtn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
        }
      });
    }

    function actualizarVarianteModal(nuevoIndice) {
      const { producto, variantes } = galeriaEstado;
      if (!producto || variantes.length < 2) return;

      const indiceSeguro = Math.max(0, Math.min(nuevoIndice, variantes.length - 1));
      const varianteActiva = variantes[indiceSeguro];
      const nuevasImagenes = varianteActiva.imagenes;

      galeriaEstado.indiceVariante = indiceSeguro;
      galeriaEstado.imagenes = nuevasImagenes;
      galeriaEstado.indice = 0;

      actualizarVarianteEnTarjeta(producto.id, indiceSeguro);

      const galleryEl = modalBody.querySelector("#modal-gallery");
      if (galleryEl) {
        galleryEl.classList.toggle("modal__gallery--multi", nuevasImagenes.length > 1);
        galleryEl.innerHTML = renderGaleriaModalHtml(producto, nuevasImagenes, indiceSeguro);
        bindModalGalleryEvents();
      }

      const variantNameEl = modalBody.querySelector("#modal-variant-name");
      if (variantNameEl) {
        variantNameEl.textContent = varianteActiva.nombre;
      }

      modalBody.querySelectorAll("[data-modal-variant]").forEach((btn) => {
        const activa = Number(btn.getAttribute("data-modal-variant")) === indiceSeguro;
        btn.classList.toggle("is-active", activa);
        btn.setAttribute("aria-pressed", activa ? "true" : "false");
      });

      const waBtn = modalBody.querySelector("#modal-wa-cta");
      if (waBtn) {
        const infoPrecio = getInfoPrecio(producto, varianteActiva);
        waBtn.setAttribute("href", buildWhatsAppUrl(infoPrecio.mensajeWa));
      }
    }

    function bindModalVariantEvents() {
      modalBody.querySelectorAll("[data-modal-variant]").forEach((swatchBtn) => {
        swatchBtn.addEventListener("click", () => {
          const idx = Number(swatchBtn.getAttribute("data-modal-variant"));
          if (Number.isInteger(idx)) {
            actualizarVarianteModal(idx);
          }
        });
      });
    }

    function bindModalCartEvents() {
      const qtyDec = modalBody.querySelector("[data-modal-qty-dec]");
      const qtyInc = modalBody.querySelector("[data-modal-qty-inc]");
      const qtyVal = modalBody.querySelector("#modal-qty-value");
      const addCartBtn = modalBody.querySelector("#modal-add-to-cart");

      const updateQtyDisplay = (nextVal) => {
        galeriaEstado.cantidad = Math.max(1, Math.min(99, nextVal));
        if (qtyVal) {
          qtyVal.textContent = String(galeriaEstado.cantidad);
        }
      };

      if (qtyDec) {
        qtyDec.addEventListener("click", () => updateQtyDisplay(galeriaEstado.cantidad - 1));
      }
      if (qtyInc) {
        qtyInc.addEventListener("click", () => updateQtyDisplay(galeriaEstado.cantidad + 1));
      }
      if (addCartBtn) {
        addCartBtn.addEventListener("click", () => {
          if (!galeriaEstado.producto) return;
          const varIdx =
            galeriaEstado.variantes.length > 0 ? galeriaEstado.indiceVariante : null;
          agregarAlCarrito(galeriaEstado.producto.id, galeriaEstado.cantidad, varIdx);
          closeModal();
        });
      }
    }

    function bindModalGalleryEvents() {
      const { imagenes } = galeriaEstado;
      if (imagenes.length <= 1) return;

      const prevBtn = modalBody.querySelector("[data-gallery-prev]");
      const nextBtn = modalBody.querySelector("[data-gallery-next]");
      const stage = modalBody.querySelector(".modal__stage");

      if (prevBtn) {
        prevBtn.addEventListener("click", () => actualizarImagenModal(galeriaEstado.indice - 1));
      }
      if (nextBtn) {
        nextBtn.addEventListener("click", () => actualizarImagenModal(galeriaEstado.indice + 1));
      }

      modalBody.querySelectorAll("[data-gallery-index]").forEach((thumbBtn) => {
        thumbBtn.addEventListener("click", () => {
          const idx = Number(thumbBtn.getAttribute("data-gallery-index"));
          if (Number.isInteger(idx)) {
            actualizarImagenModal(idx);
          }
        });
      });

      if (stage) {
        let touchStartX = 0;
        let touchStartY = 0;
        let trackingTouch = false;

        stage.addEventListener(
          "touchstart",
          (event) => {
            if (event.touches.length !== 1) return;
            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
            trackingTouch = true;
          },
          { passive: true }
        );

        stage.addEventListener(
          "touchend",
          (event) => {
            if (!trackingTouch || event.changedTouches.length === 0) return;
            trackingTouch = false;
            const dx = event.changedTouches[0].clientX - touchStartX;
            const dy = event.changedTouches[0].clientY - touchStartY;

            if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
              actualizarImagenModal(dx < 0 ? galeriaEstado.indice + 1 : galeriaEstado.indice - 1);
            }
          },
          { passive: true }
        );
      }
    }

    function openModal(productId) {
      const producto = findProductoActivoById(productId);
      if (!producto) return;

      const etiquetaVariante = getEtiquetaVariante();
      const variantes = getVariantesProducto(producto);
      const tieneSelectorVariantes = variantes.length >= 2;
      const indiceVariante = getIndiceVarianteSeleccionada(producto);
      const varianteActiva = getVarianteActiva(producto, indiceVariante);
      const imagenes = getImagenesProducto(producto, indiceVariante);
      const tieneMultiples = imagenes.length > 1;

      galeriaEstado = {
        producto,
        variantes,
        indiceVariante,
        imagenes,
        indice: 0,
        cantidad: 1,
      };

      const infoPrecio = getInfoPrecio(producto, varianteActiva);
      const precioHtml = infoPrecio.tienePrecio
        ? `<p class="product-card__price">${escapeHtml(infoPrecio.textoPrecio)}</p>`
        : `<p class="product-card__price product-card__price--consult">${escapeHtml(infoPrecio.textoPrecio)}</p>`;

      const mayoreoPillHtml = MAYOREO_ACTIVO
        ? `<span class="modal__wholesale-pill">Mayoreo (${MAYOREO_MIN}+ uds): ${escapeHtml(formatCOP(PRECIO_MAYOREO))} c/u</span>`
        : "";

      const specs = getEspecificacionesEntries(producto);
      if (producto.referencia) {
        specs.push(["Referencia", producto.referencia]);
      }

      const specsHtml =
        specs.length > 0
          ? `<dl class="modal__specs">
              ${specs
                .map(
                  ([clave, valor]) => `
                    <div>
                      <dt>${escapeHtml(clave)}</dt>
                      <dd>${escapeHtml(valor)}</dd>
                    </div>
                  `
                )
                .join("")}
            </dl>`
          : "";

      const waUrl = buildWhatsAppUrl(infoPrecio.mensajeWa);

      const variantesModalHtml = tieneSelectorVariantes
        ? `
          <div class="variant-picker variant-picker--modal" role="group" aria-label="Seleccionar ${escapeHtml(etiquetaVariante.toLowerCase())} de ${escapeHtml(producto.nombre)}">
            <p class="variant-picker__heading">
              ${escapeHtml(etiquetaVariante)}: <strong id="modal-variant-name">${escapeHtml(varianteActiva.nombre)}</strong>
            </p>
            <div class="variant-picker__swatches">
              ${variantes
                .map(
                  (variante, idx) => `
                    <button
                      type="button"
                      class="variant-swatch variant-swatch--modal${idx === indiceVariante ? " is-active" : ""}"
                      data-modal-variant="${idx}"
                      ${variante.hex ? `style="--swatch-color: ${escapeHtml(variante.hex)};"` : ""}
                      aria-label="Seleccionar ${escapeHtml(etiquetaVariante.toLowerCase())} ${escapeHtml(variante.nombre)}"
                      aria-pressed="${idx === indiceVariante ? "true" : "false"}"
                      title="${escapeHtml(variante.nombre)}"
                    ></button>
                  `
                )
                .join("")}
            </div>
          </div>
        `
        : "";

      modalBody.innerHTML = `
        <div class="modal__gallery${tieneMultiples ? " modal__gallery--multi" : ""}" id="modal-gallery">
          ${renderGaleriaModalHtml(producto, imagenes, indiceVariante)}
        </div>
        <div class="modal__content">
          <span class="product-card__category">${escapeHtml(producto.categoria)}${producto.referencia ? ` · ${escapeHtml(producto.referencia)}` : ""}</span>
          <h2 id="modal-title">${escapeHtml(producto.nombre)}</h2>
          <p class="product-card__desc">${escapeHtml(producto.descripcion)}</p>
          ${variantesModalHtml}
          ${specsHtml}
          <div class="modal__price-box">
            ${precioHtml}
            ${mayoreoPillHtml}
          </div>
          <div class="modal__purchase-row">
            <div class="qty-stepper" role="group" aria-label="Seleccionar cantidad">
              <button type="button" class="qty-stepper__btn" data-modal-qty-dec aria-label="Disminuir cantidad">&minus;</button>
              <span class="qty-stepper__value" id="modal-qty-value" aria-live="polite">1</span>
              <button type="button" class="qty-stepper__btn" data-modal-qty-inc aria-label="Aumentar cantidad">+</button>
            </div>
            <button type="button" class="btn btn--primary modal__add-btn" id="modal-add-to-cart">
              ${CART_PLUS_ICON_SVG}
              <span>Agregar al carrito</span>
            </button>
          </div>
          <a
            href="${waUrl}"
            id="modal-wa-cta"
            class="btn btn--secondary btn--sm modal__wa-secondary"
            target="_blank"
            rel="noopener noreferrer"
          >
            ${WA_ICON_SVG}
            <span>${escapeHtml(infoPrecio.textoBotonWa)}</span>
          </a>
          <p class="modal__shipping-note">${escapeHtml(notaModal)}</p>
        </div>
      `;

      bindModalGalleryEvents();
      bindModalVariantEvents();
      bindModalCartEvents();

      modal.hidden = false;
      modal.setAttribute("aria-hidden", "false");
      syncBodyScrollLock();
    }

    function closeModal() {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
      galeriaEstado = {
        producto: null,
        variantes: [],
        indiceVariante: 0,
        imagenes: [],
        indice: 0,
        cantidad: 1,
      };
      syncBodyScrollLock();
    }

    grid.addEventListener("click", (event) => {
      if (event.target.closest("[data-card-variant], [data-add-to-cart]")) return;
      const trigger = event.target.closest("[data-open-modal]");
      if (trigger) {
        openModal(trigger.getAttribute("data-open-modal"));
      }
    });

    grid.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        const trigger = event.target.closest("[data-open-modal]");
        if (trigger && trigger.tagName !== "BUTTON") {
          event.preventDefault();
          openModal(trigger.getAttribute("data-open-modal"));
        }
      }
    });

    modal.querySelectorAll("[data-modal-close]").forEach((el) => {
      el.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", (event) => {
      if (modal.hidden) return;
      if (event.key === "Escape") {
        closeModal();
      } else if (galeriaEstado.imagenes.length > 1) {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          actualizarImagenModal(galeriaEstado.indice - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          actualizarImagenModal(galeriaEstado.indice + 1);
        }
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 9. NAVEGACIÓN MÓVIL
  // ---------------------------------------------------------------------------
  function initMobileNav() {
    const toggle = document.getElementById("nav-toggle");
    const nav = document.getElementById("main-nav");
    if (!toggle || !nav) return;

    function setOpen(open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute(
        "aria-label",
        open ? "Cerrar menú de navegación" : "Abrir menú de navegación"
      );
    }

    toggle.addEventListener("click", () => {
      setOpen(!nav.classList.contains("is-open"));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 10. INICIALIZACIÓN GENERAL
  // ---------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    const yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    initNegocioConfig();
    initRedesSociales();
    initWhatsAppGeneralLinks();
    initFiltros();
    initBuscador();
    initSelectorVariantesTarjetas();
    renderCatalogo();
    initCarrito();
    initModal();
    initMobileNav();
  });
})();
