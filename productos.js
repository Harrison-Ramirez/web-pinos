/**
 * ============================================================================
 * CATÁLOGO DE PRODUCTOS / SERVICIOS — PLANTILLA BASE DE AGENCIA
 * ============================================================================
 *
 * CÓMO AGREGAR NUEVOS PRODUCTOS:
 * 1. Crea una subcarpeta dentro de `img/` con el nombre base del producto en
 *    minúsculas y sin espacios (ej. `img/producto-destacado/`).
 * 2. Copia allí una o varias fotos (`1.jpg`, `2.jpg`, ...) y ejecuta
 *    `python optimizar_imagenes.py` desde la raíz para convertirlas a `.webp`
 *    (máx. 1200px de ancho, calidad 82) y eliminar los originales pesados.
 * 3. Agrega el objeto en `PRODUCTOS` con `imagenes: ["img/carpeta/1.webp", ...]`.
 *    (Se mantiene compatibilidad retroactiva si algún ítem antiguo usa `imagen: "..."`.)
 *
 * ESTRUCTURA DE CADA ELEMENTO EN `PRODUCTOS`:
 * - id               (number)  Identificador único numérico (1, 2, 3, ...).
 * - referencia       (string)  Código SKU o referencia interna (ej. "PROD-001").
 * - nombre           (string)  Nombre visible del producto o servicio.
 * - categoria        (string)  Categoría para agrupar. Los botones de filtro del
 *                              catálogo se generan automáticamente con las
 *                              categorías presentes en este arreglo.
 * - especificaciones (object)  Pares clave-valor adaptables a cualquier rubro
 *                              (ej. Material, Presentación, Medidas, Garantía).
 *                              En la tarjeta se muestran los 2 primeros; en el
 *                              modal se muestran todos.
 * - precio           (string|number|null)
 *                              Opcional. Si es `null`, `0` o `""`, la web muestra
 *                              automáticamente "Consultar precio" y cambia el
 *                              botón de WhatsApp a "Cotizar por WhatsApp".
 *                              Si indicas un precio (ej. "$85.000 COP" o 85000),
 *                              se muestra directamente en la tarjeta y el modal.
 * - destacado        (string)  Opcional. Etiqueta superior (ej. "Más vendido",
 *                              "Nuevo", "Bajo pedido"). Déjalo "" si no aplica.
 * - descripcion      (string)  Descripción breve (2-3 líneas recomendadas).
 * - imagenes         (array)   Lista de rutas `.webp` dentro de `img/<carpeta>/`
 *                              (ej. ["img/producto-destacado/1.webp", "img/producto-destacado/2.webp"]).
 *                              Si tiene más de 1 foto, activa el contador `1/N` en
 *                              la tarjeta y la galería con flechas, miniaturas y
 *                              swipe en el modal. Si está vacío (`[]`), muestra un
 *                              respaldo SVG limpio sin errores.
 * - variantes        (array)   Opcional. Variantes de color/acabado/diseño del producto:
 *                              [{ nombre: "Rojo", hex: "#B91C1C", imagenes: ["img/producto/rojo/1.webp"] }, ...].
 *                              Con 2 o más variantes activa swatches clicables en tarjeta y modal,
 *                              sincroniza la galería, añade `<etiquetaVariante>: <nombre>` en
 *                              WhatsApp y permite buscar por nombre de variante.
 * - encuadre         (string)  Opcional. Posición CSS del recorte (`object-position`),
 *                              por ejemplo "center 50%" o "center top".
 * - ajuste           (string)  Opcional. Usa "cover" (por defecto) o "contain"
 *                              para fotos verticales altas que no deben recortarse.
 * - placeholderTipo  (string)  Ilustración de respaldo mientras no haya foto:
 *                              "producto" | "paquete" | "servicio" | "estrella".
 */

const PRODUCTOS = [
  {
    id: 1,
    referencia: "PROD-001",
    nombre: "Producto Destacado de Ejemplo",
    categoria: "Destacados",
    especificaciones: {
      Presentación: "Estándar / Personalizable",
      Disponibilidad: "Entrega inmediata",
      Garantía: "Directa con el negocio",
    },
    precio: "$85.000 COP",
    destacado: "Más vendido",
    descripcion:
      "Descripción clara y breve del producto principal. Destaca sus beneficios, calidad de fabricación y por qué es la opción favorita de tus clientes.",
    imagenes: [
      "img/producto-destacado/1.webp",
      "img/producto-destacado/2.webp",
    ],
    encuadre: "center 50%",
    ajuste: "cover",
    placeholderTipo: "producto",
  },
  {
    id: 2,
    referencia: "PROD-002",
    nombre: "Edición Especial bajo Pedido",
    categoria: "Destacados",
    especificaciones: {
      Presentación: "A medida según requerimiento",
      "Tiempo de entrega": "3 a 5 días hábiles",
      Acabado: "Premium seleccionado",
    },
    precio: null, // null o 0 = muestra "Consultar precio" y botón "Cotizar por WhatsApp"
    destacado: "Bajo pedido",
    descripcion:
      "Referencia pensada para trabajos personalizados o cotizaciones a medida. Ideal cuando el precio depende de dimensiones, cantidad o acabados.",
    imagenes: [], // Ejemplo al subir fotos: ["img/edicion-especial/1.webp", "img/edicion-especial/2.webp"]
    encuadre: "center 50%",
    ajuste: "cover",
    placeholderTipo: "estrella",
  },
  {
    id: 3,
    referencia: "COL-003",
    nombre: "Combo o Paquete Recomendado",
    categoria: "Colección Clásica",
    especificaciones: {
      Contenido: "Set completo listo para entregar",
      Disponibilidad: "En stock",
      Empaque: "Protegido para envío",
    },
    precio: "$140.000 COP",
    destacado: "Nuevo",
    descripcion:
      "Ejemplo de paquete o referencia clásica del catálogo. Incluye los detalles esenciales para facilitar la decisión de compra y el contacto por WhatsApp.",
    imagenes: [], // Ejemplo al subir foto: ["img/combo-recomendado/1.webp"]
    encuadre: "center 50%",
    ajuste: "contain", // Útil para fotos verticales altas sin recortes
    placeholderTipo: "paquete",
  },
  {
    id: 4,
    referencia: "SRV-004",
    nombre: "Servicio o Asesoría Especializada",
    categoria: "Servicios",
    especificaciones: {
      Modalidad: "Presencial o a domicilio",
      Agenda: "Cita previa por WhatsApp",
      Cobertura: "Local y alrededores",
    },
    precio: null, // null o 0 = muestra "Consultar precio" y botón "Cotizar por WhatsApp"
    destacado: "Atención directa",
    descripcion:
      "También puedes usar este catálogo para mostrar servicios locales, mantenimientos, reservas o asesorías con botón directo de cotización.",
    imagenes: [], // Ejemplo al subir foto: ["img/servicio-asesoria/1.webp"]
    encuadre: "center 50%",
    ajuste: "cover",
    placeholderTipo: "servicio",
  },
];
