/**
 * ============================================================================
 * CONFIGURACIÓN CENTRAL DEL NEGOCIO — PLANTILLA BASE DE AGENCIA
 * ============================================================================
 * Edita únicamente este archivo (junto con las variables de `:root` en
 * `styles.css` y el catálogo en `productos.js`) para adaptar el sitio a un
 * nuevo cliente local.
 *
 * IMPORTANTE PARA SEO / WHATSAPP:
 * Actualiza también las etiquetas `<title>`, `description` y Open Graph (`og:*`)
 * en `index.html`, ya que las vistas previas de WhatsApp y redes leen el HTML
 * estático antes de ejecutar JavaScript.
 */

const CONFIG_NEGOCIO = {
  // --------------------------------------------------------------------------
  // 1. IDENTIDAD PRINCIPAL
  // --------------------------------------------------------------------------
  nombre: "Tu Negocio Local",
  nombreCorto: "TU NEGOCIO", // Texto principal junto al logo en navbar/footer
  eslogan: "Calidad y atención cercana", // Subtítulo corto bajo el nombre
  descripcionCorta:
    "Negocio local especializado en productos y servicios seleccionados con atención personalizada, calidad garantizada y entregas ágiles.",
  ciudad: "Bogotá, Colombia",
  piePaginaNota: "Atención personalizada · Calidad garantizada.",

  // --------------------------------------------------------------------------
  // 2. LOGOS E IMÁGENES DE MARCA (carpeta img/brand/)
  // --------------------------------------------------------------------------
  // Deja el valor vacío ("") mientras no exista el archivo para mostrar el
  // monograma automático o la ilustración vectorial sin errores 404.
  logos: {
    principal: "", // Ej: "img/brand/logo.webp" o "img/brand/logo.svg"
    claro: "",     // Opcional para fondo oscuro del footer. Ej: "img/brand/logo-claro.webp"
    favicon: "",   // Ej: "img/brand/favicon.png" o "img/brand/logo.svg"
    heroImagen: "", // Opcional: foto destacada del Hero. Ej: "img/brand/hero-portada.webp"
  },

  // --------------------------------------------------------------------------
  // 3. WHATSAPP (SIN SÍMBOLOS NI ESPACIOS)
  // --------------------------------------------------------------------------
  whatsapp: {
    numero: "573000000000", // Código de país + número sin "+" ni espacios (ej. 573000000000)
    mensajeGeneral:
      "Hola, me gustaría recibir asesoría y conocer más información sobre sus productos y servicios.",
    prefijoProducto:
      "Hola, estoy interesado(a) en cotizar", // Se completa automáticamente con nombre y referencia
    sufijoProducto:
      "¿Me podrían compartir disponibilidad, precio y opciones de entrega?",
    textoFlotante: "¿Te asesoramos?",
    etiquetaBotonNav: "WhatsApp",
    etiquetaBotonHero: "Escribir por WhatsApp",
  },

  // --------------------------------------------------------------------------
  // 4. DIRECCIÓN, HORARIOS Y ENTREGAS
  // --------------------------------------------------------------------------
  direccion: {
    completa: "Calle 10 # 20-30, Barrio Centro, Bogotá",
    corta: "Calle 10 # 20-30 · Bogotá",
  },
  horarios: {
    completo: "Lunes a Sábado de 9:00 a. m. a 7:00 p. m.",
    corto: "Lun – Sáb · 9:00 a. m. – 7:00 p. m.",
    etiquetaEstado: "Atención presencial y WhatsApp",
  },
  entregas: {
    titulo: "Envíos y Entregas",
    descripcion:
      "Retiro directo en punto físico o envíos seguros a domicilio y a nivel nacional. Consulta costos y tiempos por WhatsApp.",
    notaModal:
      "Consulta disponibilidad inmediata, tiempos de entrega y cobertura de envíos directamente por WhatsApp.",
  },

  // --------------------------------------------------------------------------
  // 5. GOOGLE MAPS
  // --------------------------------------------------------------------------
  googleMaps: {
    // Enlace que abre la ubicación en Google Maps al hacer clic en el botón
    url: "https://www.google.com/maps/search/?api=1&query=Bogota+Colombia",
    // URL para incrustar en el <iframe> (puedes usar el enlace "Insertar un mapa" de Google Maps)
    embedUrl:
      "https://maps.google.com/maps?q=Bogota,+Colombia&t=&z=13&ie=UTF8&iwloc=&output=embed",
  },

  // --------------------------------------------------------------------------
  // 6. REDES SOCIALES
  // --------------------------------------------------------------------------
  // Deja una red vacía ("") si el negocio no la usa: el botón se ocultará
  // automáticamente del pie de página.
  redesSociales: {
    nombreVisible: "@tunegociolocal",
    instagram: "https://www.instagram.com/",
    facebook: "https://www.facebook.com/",
    tiktok: "https://www.tiktok.com/",
    youtube: "",
  },

  // --------------------------------------------------------------------------
  // 7. CONTENIDO EDITABLE DE SECCIONES (HERO, PROPUESTA, CATÁLOGO, UBICACIÓN)
  // --------------------------------------------------------------------------
  hero: {
    eyebrow: "Bogotá, Colombia · Atención personalizada",
    titulo: "Soluciones y productos locales pensados para ti.",
    subtitulo:
      "Descubre nuestro catálogo actualizado, conoce nuestra propuesta y cotiza en segundos directamente por WhatsApp.",
    botonPrimario: "Explorar Catálogo",
    insigniaEtiqueta: "Destacado del mes",
    insigniaTitulo: "Calidad local · Atención directa",
    estadisticas: [
      { etiqueta: "Experiencia", valor: "+10 años" },
      { etiqueta: "Calidad", valor: "Garantizada" },
      { etiqueta: "Cobertura", valor: "Local y nacional" },
    ],
  },

  propuestaValor: {
    eyebrow: "Por qué elegirnos",
    titulo: "Compromiso real en cada producto y servicio",
    descripcion:
      "Combinamos atención cercana, materiales confiables y procesos claros para ofrecerte una experiencia sin complicaciones.",
    pilares: [
      {
        icono: "calidad", // Opciones: "calidad", "trayectoria", "envio", "atencion"
        titulo: "Calidad Seleccionada",
        texto:
          "Trabajamos con estándares claros y cuidamos cada detalle para entregar productos confiables y duraderos.",
      },
      {
        icono: "trayectoria",
        titulo: "Atención Personalizada",
        texto:
          "Te asesoramos directamente por WhatsApp o en nuestro punto físico para elegir exactamente lo que necesitas.",
      },
      {
        icono: "envio",
        titulo: "Entregas Confiables",
        texto:
          "Coordinamos retiro en tienda o despachos seguros a tu dirección con seguimiento claro en todo momento.",
      },
    ],
  },

  catalogo: {
    eyebrow: "Catálogo Digital",
    titulo: "Nuestros Productos y Servicios",
    descripcion:
      "Explora las referencias disponibles por categoría. Toca cualquier tarjeta para ver su ficha completa o cotizar por WhatsApp.",
    etiquetaSingular: "producto",
    etiquetaPlural: "productos",
    etiquetaVariante: "Color", // Personalizable por cliente: "Acabado", "Diseño", "Talla", "Estilo", etc.
    textoConsultarPrecio: "Consultar precio",
    textoVacio:
      "Aún no hay elementos registrados en esta categoría. Escríbenos por WhatsApp para recibir asesoría personalizada.",
  },

  ubicacion: {
    eyebrow: "Visítanos o contáctanos",
    titulo: "Ubicación y Horarios",
    descripcion:
      "Encuéntranos en nuestro punto de atención o escríbenos para coordinar tu pedido sin salir de casa.",
    botonMapa: "Ver en Google Maps",
    botonWhatsapp: "Coordinar visita o pedido",
  },
};
