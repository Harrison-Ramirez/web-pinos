/**
 * ============================================================================
 * CONFIGURACIÓN CENTRAL DEL NEGOCIO — PINOS
 * ============================================================================
 * Edita únicamente este archivo (junto con las variables de `:root` en
 * `styles.css` y el catálogo en `productos.js`) para actualizar textos,
 * precios de mayoreo, WhatsApp, horarios o canales de contacto.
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
  nombre: "Pinos",
  nombreCorto: "Pinos",
  eslogan: "Tu estilo, en cada pin.",
  descripcionCorta:
    "Pines coleccionables al detal ($8.000) y al por mayor ($6.000 c/u desde 5 unidades). Desde Tunja con envíos a toda Colombia.",
  ciudad: "Tunja, Boyacá",
  piePaginaNota: "Detal y mayoreo · Envíos seguros desde Tunja a toda Colombia.",

  // --------------------------------------------------------------------------
  // 2. LOGOS E IMÁGENES DE MARCA (carpeta img/brand/)
  // --------------------------------------------------------------------------
  logos: {
    principal: "img/brand/logo.svg",
    claro: "img/brand/logo.svg",
    favicon: "img/brand/logo.svg",
    heroImagen: "",
  },

  // --------------------------------------------------------------------------
  // 3. REGLAS DE MAYOREO (CONTROL CENTRALIZADO DEL CARRITO)
  // --------------------------------------------------------------------------
  mayoreo: {
    activo: true,
    minimoUnidades: 5,
    precioDetal: 8000,
    precioMayoreo: 6000,
  },

  // --------------------------------------------------------------------------
  // 4. WHATSAPP (SIN SÍMBOLOS NI ESPACIOS)
  // --------------------------------------------------------------------------
  whatsapp: {
    numero: "573178103152",
    mensajeGeneral:
      "Hola, vi su página web y me interesaría ser tu cliente",
    prefijoProducto:
      "Hola Pinos, me interesa el pin",
    sufijoProducto:
      "¿Me confirmas disponibilidad y opciones de envío?",
    textoFlotante: "¿Pedidos o dudas?",
    etiquetaBotonNav: "WhatsApp",
    etiquetaBotonHero: "Hablar por WhatsApp",
  },

  // --------------------------------------------------------------------------
  // 5. DIRECCIÓN, HORARIOS Y ENTREGAS
  // --------------------------------------------------------------------------
  direccion: {
    completa: "Tunja, Boyacá · Tienda digital con envíos a toda Colombia",
    corta: "Tunja, Boyacá · Colombia",
  },
  horarios: {
    completo: "Atención 24/7 por WhatsApp",
    corto: "Atención 24/7 por WhatsApp",
    etiquetaEstado: "Atención 24/7 por WhatsApp",
  },
  entregas: {
    titulo: "Envíos Nacionales",
    descripcion: "Envíos seguros a nivel nacional desde Tunja",
    notaModal:
      "Detal $8.000 c/u · Mayoreo desde 5 unidades surtidas a $6.000 c/u. Envíos seguros a nivel nacional desde Tunja.",
  },

  // --------------------------------------------------------------------------
  // 6. GOOGLE MAPS (VACÍO = AUTO-OCULTO)
  // --------------------------------------------------------------------------
  googleMaps: {
    url: "",
    embedUrl: "",
  },

  // --------------------------------------------------------------------------
  // 7. REDES SOCIALES (VACÍAS = AUTO-OCULTAS)
  // --------------------------------------------------------------------------
  redesSociales: {
    nombreVisible: "",
    instagram: "",
    facebook: "",
    tiktok: "",
    youtube: "",
  },

  // --------------------------------------------------------------------------
  // 8. CONTENIDO EDITABLE DE SECCIONES
  // --------------------------------------------------------------------------
  hero: {
    eyebrow: "Tunja, Boyacá · Envíos a toda Colombia",
    titulo: "Tu estilo, en cada pin coleccionable.",
    subtitulo:
      "Personaliza tus chaquetas, morrales y gorras con pines metálicos esmaltados. Lleva desde 1 unidad a $8.000 o arma tu combo surtido de 5 o más a $6.000 c/u.",
    botonPrimario: "Ver Pines",
    insigniaEtiqueta: "Descuento automático",
    insigniaTitulo: "5+ pines surtidos a $6.000 c/u",
    estadisticas: [
      { etiqueta: "Precio Detal", valor: "$8.000 c/u" },
      { etiqueta: "Mayoreo (5+ uds)", valor: "$6.000 c/u" },
      { etiqueta: "Cobertura", valor: "Toda Colombia" },
    ],
  },

  propuestaValor: {
    eyebrow: "Por qué elegir Pinos",
    titulo: "Pines con flow para coleccionar o emprender",
    descripcion:
      "Diseños nítidos en metal esmaltado, descuento mayorista automático en tu carrito y atención directa 24/7 por WhatsApp.",
    pilares: [
      {
        icono: "calidad",
        titulo: "Acabado Metálico Esmaltado",
        texto:
          "Colores vivos, líneas definidas y broche seguro para lucir en denim, morrales, cartucheras o gorras sin perder brillo.",
      },
      {
        icono: "trayectoria",
        titulo: "Mayoreo Desde 5 Unidades",
        texto:
          "Combina los diseños que quieras en tu carrito: al completar 5 pines, todos bajan automáticamente de $8.000 a $6.000 c/u.",
      },
      {
        icono: "envio",
        titulo: "Envíos Desde Tunja a Todo el País",
        texto:
          "Despachamos tu pedido protegido a cualquier ciudad de Colombia y te acompañamos 24/7 por WhatsApp.",
      },
    ],
  },

  catalogo: {
    eyebrow: "Catálogo Pinos",
    titulo: "Explora Nuestros Pines",
    descripcion:
      "Mezcla tus diseños favoritos en el carrito. El precio mayorista de $6.000 c/u se activa solo al sumar 5 unidades.",
    etiquetaSingular: "pin",
    etiquetaPlural: "pines",
    etiquetaVariante: "Diseño",
    textoConsultarPrecio: "Consultar precio",
    textoVacio:
      "Aún no hay pines registrados en esta categoría. Escríbenos por WhatsApp para conocer los próximos lanzamientos.",
  },

  ubicacion: {
    eyebrow: "Pedidos y cobertura",
    titulo: "Envíos y Atención 24/7",
    descripcion:
      "Atendemos pedidos al detal y al por mayor desde Tunja hacia toda Colombia. Arma tu carrito o escríbenos directo por WhatsApp.",
    botonMapa: "Ver en Google Maps",
    botonWhatsapp: "Escribir por WhatsApp",
  },
};
