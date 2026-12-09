/**
 * ============================================================================
 * CATÁLOGO DE PRODUCTOS — PINOS
 * ============================================================================
 *
 * CÓMO AGREGAR NUEVOS PINES:
 * 1. Crea una subcarpeta dentro de `img/` con el nombre base en minúsculas y
 *    guiones (ej. `img/pines-anime/`).
 * 2. Copia allí las fotos (`.jpg`, `.jpeg`, `.png`) y ejecuta
 *    `python optimizar_imagenes.py` desde la raíz para convertirlas a `.webp`
 *    (máx. 1200px de ancho, calidad 82) y eliminar los originales pesados.
 * 3. Agrega cada pin en `PRODUCTOS` con `precio: 8000` (el descuento mayorista
 *    desde 5 unidades se calcula automáticamente según `CONFIG_NEGOCIO.mayoreo`).
 *
 * ESTRUCTURA DE CADA ELEMENTO EN `PRODUCTOS`:
 * - id               (number)  Identificador único numérico (1, 2, 3, ...).
 * - referencia       (string)  Código correlativo (ej. "PIN-001").
 * - nombre           (string)  Nombre comercial llamativo del pin.
 * - categoria        (string)  Categoría para agrupar (los filtros se generan solos).
 * - especificaciones (object)  Material, Tamaño aproximado, Modalidad, etc.
 * - precio           (number)  Precio al detal en COP (ej. 8000).
 * - destacado        (string)  Opcional. Etiqueta superior ("Más vendido", "Nuevo", etc.).
 * - descripcion      (string)  Descripción breve y juvenil.
 * - imagenes         (array)   Lista de rutas `.webp` exactas dentro de `img/`.
 * - variantes        (array)   Opcional. [{ nombre, hex, imagenes }, ...] para
 *                              pines con subcarpetas internas de color/diseño.
 * - encuadre         (string)  Posición CSS (`object-position`).
 * - ajuste           (string)  "contain" recomendado para pines troquelados.
 * - placeholderTipo  (string)  "producto" | "paquete" | "servicio" | "estrella".
 */

const PRODUCTOS = [
  {
    id: 1,
    referencia: "PIN-001",
    nombre: "Snoopy Clásico Caminando",
    categoria: "Pop & Cultura",
    especificaciones: {
      Material: "Metal esmaltado con broche mariposa",
      "Tamaño aproximado": "3.0 × 2.4 cm",
      Modalidad: "Detal y Mayoreo",
    },
    precio: 8000,
    destacado: "Más vendido",
    descripcion:
      "El Snoopy de toda la vida en pose clásica de perfil con su icónico collar rojo. Minimalista, brillante y perfecto para combinar en chaquetas de jean o morrales.",
    imagenes: ["img/pines-Snoopy/pin-01.webp"],
    encuadre: "center 50%",
    ajuste: "contain",
    placeholderTipo: "estrella",
  },
  {
    id: 2,
    referencia: "PIN-002",
    nombre: "Snoopy Aviador Lector",
    categoria: "Coleccionables",
    especificaciones: {
      Material: "Metal esmaltado con broche mariposa",
      "Tamaño aproximado": "3.0 × 2.7 cm",
      Modalidad: "Detal y Mayoreo",
    },
    precio: 8000,
    destacado: "Favorito",
    descripcion:
      "Snoopy con casco y gafas de aviador turquesa, bufanda roja y sumergido en un buen libro. Un pin con personalidad única para fans de la lectura y la aventura.",
    imagenes: ["img/pines-Snoopy/pin-02.webp"],
    encuadre: "center 50%",
    ajuste: "contain",
    placeholderTipo: "estrella",
  },
  {
    id: 3,
    referencia: "PIN-003",
    nombre: "Snoopy & Woodstock Abrazo",
    categoria: "Pop & Cultura",
    especificaciones: {
      Material: "Metal esmaltado con broche mariposa",
      "Tamaño aproximado": "3.2 × 2.3 cm",
      Modalidad: "Detal y Mayoreo",
    },
    precio: 8000,
    destacado: "Top regalo",
    descripcion:
      "La dupla más tierna de Peanuts: Snoopy abrazando a su inseparable amigo Woodstock en esmalte amarillo brillante. Ideal para regalar o llevar con tu persona favorita.",
    imagenes: ["img/pines-Snoopy/pin-03.webp"],
    encuadre: "center 50%",
    ajuste: "contain",
    placeholderTipo: "estrella",
  },
  {
    id: 4,
    referencia: "PIN-004",
    nombre: "Snoopy Sonrisa Tierna",
    categoria: "Pop & Cultura",
    especificaciones: {
      Material: "Metal esmaltado con broche mariposa",
      "Tamaño aproximado": "3.0 × 2.3 cm",
      Modalidad: "Detal y Mayoreo",
    },
    precio: 8000,
    destacado: "Nuevo",
    descripcion:
      "Sonrisa serena, ojitos cerrados y manitas juntas con su clásico collar rojo. Un toque dulce y lleno de buena vibra para gorras, totas o cartucheras.",
    imagenes: ["img/pines-Snoopy/pin-04.webp"],
    encuadre: "center 50%",
    ajuste: "contain",
    placeholderTipo: "estrella",
  },
  {
    id: 5,
    referencia: "PIN-005",
    nombre: "Snoopy Baile Feliz",
    categoria: "Coleccionables",
    especificaciones: {
      Material: "Metal esmaltado con broche mariposa",
      "Tamaño aproximado": "3.1 × 2.8 cm",
      Modalidad: "Detal y Mayoreo",
    },
    precio: 8000,
    destacado: "Nuevo",
    descripcion:
      "¡Pura energía positiva! Snoopy saltando de alegría con los brazos abiertos y las orejas al viento. Resalta al instante en cualquier prenda o accesorio.",
    imagenes: ["img/pines-Snoopy/pin-05.webp"],
    encuadre: "center 50%",
    ajuste: "contain",
    placeholderTipo: "estrella",
  },
];
