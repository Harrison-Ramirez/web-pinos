# Guía Operativa de Agencia — Plantilla Maestra y Flujo `/actualizar-catalogo`

Este documento estandariza dos flujos permanentes para todos los sitios construidos sobre la plantilla maestra (`plantilla-agencia-base`):

1. **Cómo crear un cliente nuevo** sin modificar la lógica base en `app.js`.
2. **Cómo gestionar y actualizar el catálogo** mediante subcarpetas por producto (`img/<producto>/`) y variantes (`img/<producto>/<variante>/`), optimización recursiva a `.webp` con `optimizar_imagenes.py`, buscador en tiempo real combinado con filtros por categoría, galería multi-imagen (`imagenes: [...]`), selector opcional de variantes (`variantes: [...]`), soporte sin precio (`precio: null`) y el workflow `/actualizar-catalogo`.

---

## Estructura del Proyecto

```text
plantilla-agencia-base/
├── .agent/
│   └── workflows/
│       └── actualizar-catalogo.md  # Regla/workflow automático /actualizar-catalogo
├── .gitignore                      # Ignora inventario_base.csv, .netlify/ y cachés temporales
├── index.html                      # Maquetación semántica y metadatos SEO / Open Graph
├── styles.css                      # Identidad visual controlada desde 7 variables en :root
├── config.js                       # Datos centralizados del negocio (WhatsApp, redes, mapa, horarios, textos, logos)
├── productos.js                    # Base de datos editable del catálogo (imagenes, variantes opcionales y precio opcional)
├── app.js                          # Lógica de hidratación, buscador en tiempo real, filtros, variantes, galería multi-imagen, modal y WhatsApp
├── optimizar_imagenes.py           # Script recursivo: convierte .jpg/.jpeg/.png en img/<producto>/ y img/<producto>/<variante>/ a .webp y borra originales
├── exportar_sheets.py              # (Opcional) Exporta PRODUCTOS a inventario_base.csv (UTF-8-SIG) con columnas dinámicas
├── sincronizar_sheets.py           # (Opcional) Sincroniza productos.js desde Google Sheets CSV antes de publicar
├── netlify.toml.example            # (Opcional) Plantilla de build Netlify; renombrar a netlify.toml solo si se usa Sheets
├── img/
│   ├── brand/                      # Logos del cliente, favicon y portada Open Graph (NO procesada por optimizar_imagenes.py)
│   ├── producto-destacado/         # Ejemplo de subcarpeta por producto sin variantes (1.webp, 2.webp, ...)
│   │   ├── 1.webp
│   │   └── 2.webp
│   └── producto-con-variantes/     # Ejemplo opcional de producto con subcarpetas por variante
│       ├── negro/
│       │   ├── 1.webp
│       │   └── 2.webp
│       └── arena/
│           └── 1.webp
└── INSTRUCCIONES_CATALOGO.md       # Esta guía operativa
```

> **Importante sobre `img/brand/`:** Nunca muevas ni optimices automáticamente logos, favicon ni portadas Open Graph dentro de `img/brand/`. El script `optimizar_imagenes.py` omite `img/brand/` y solo procesa las subcarpetas de productos dentro de `img/`.

---

## Parte 1: Cómo Crear un Cliente Nuevo

Sigue este orden para levantar el sitio de un nuevo negocio local en minutos sin tocar la lógica en `app.js`:

### Paso 1. Duplicar la plantilla maestra
1. Copia la carpeta `plantilla-agencia-base` con el nombre del cliente (ej. `web-cafe-altiplano`).
2. Inicializa el repositorio (`git init`) y conéctalo a su repositorio remoto en GitHub y sitio en Netlify (rama `main` con despliegue automático).

### Paso 2. Configurar la identidad visual en `styles.css`
Abre `styles.css` y edita **únicamente las 7 variables principales** al inicio de `:root`:

```css
:root {
  --color-primario: #1F2937;
  --color-secundario: #52606D;
  --color-acento: #C25934;
  --color-fondo: #FAF8F5;
  --color-texto: #1C1917;

  --fuente-titulos: "Playfair Display", Georgia, serif;
  --fuente-cuerpo: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
```

- Todos los demás tokens (fondos suaves, tarjetas, bordes, sombras, buscador del catálogo, footer, galería del modal, badges y placeholders) se calculan automáticamente con `color-mix()`.
- Si cambias `--fuente-titulos` o `--fuente-cuerpo`, actualiza también el `<link>` de Google Fonts en el `<head>` de `index.html`.
- Verifica que `--color-texto` sobre `--color-fondo` y `--color-acento` con texto blanco mantengan buen contraste legible (WCAG AA).

### Paso 3. Cargar los archivos de marca en `img/brand/`
Guarda los activos gráficos del cliente dentro de `img/brand/`:
- `logo.svg` o `logo.webp`: logotipo principal para la barra de navegación.
- `logo-claro.svg` o `logo-claro.webp` *(opcional)*: versión clara para el pie de página oscuro.
- `favicon.png` o `favicon.svg`: ícono de pestaña del navegador (recomendado 64×64 o SVG cuadrado).
- `hero-portada.webp` *(opcional)*: fotografía destacada del Hero (relación aproximada 4:5, máx. 1200 px de ancho).
- `og-cover.webp` o `og-cover.jpg`: imagen de vista previa para WhatsApp y redes (1200×630 px).

### Paso 4. Centralizar los datos del negocio en `config.js`
Edita `CONFIG_NEGOCIO` en `config.js`:
- **Identidad:** `nombre`, `nombreCorto`, `eslogan`, `descripcionCorta`, `ciudad`.
- **Logos:** apunta `logos.principal`, `logos.claro`, `logos.favicon` y `logos.heroImagen` a las rutas en `img/brand/` (si se dejan vacías `""`, la web muestra un monograma automático sin errores 404).
- **WhatsApp:** configura `whatsapp.numero` **sin símbolos ni espacios** (código de país + número, ej. `"573101234567"`), junto con `mensajeGeneral`, `prefijoProducto`, `sufijoProducto` y `textoFlotante`.
- **Dirección y horarios:** `direccion.completa`, `direccion.corta`, `horarios.completo`, `horarios.corto`, `horarios.etiquetaEstado` y el bloque `entregas`.
- **Google Maps (auto-ocultable):**
  - `googleMaps.url`: enlace de apertura directa en Google Maps. Si queda `""`, se ocultan los botones/enlaces de mapa y el CTA de WhatsApp pasa a botón primario.
  - `googleMaps.embedUrl`: URL del `iframe` (en Google Maps → *Compartir* → *Insertar un mapa* → copiar solo el atributo `src`). Si queda `""`, se oculta la tarjeta del mapa y la información se expande limpiamente.
- **Redes sociales (auto-ocultables):** coloca las URLs oficiales en `redesSociales` (`instagram`, `facebook`, `tiktok`, `youtube`). Cualquier red vacía (`""`) se oculta automáticamente; si no hay ninguna red activa, se oculta todo el bloque de redes del footer.
- **Textos de secciones:** ajusta `hero`, `propuestaValor`, `catalogo` (incluyendo `catalogo.etiquetaVariante`, por defecto `"Color"`, personalizable a `"Acabado"`, `"Diseño"`, `"Talla"` o `"Estilo"`) y `ubicacion` al tono del cliente.

### Paso 5. Actualizar metadatos estáticos en `index.html`
Aunque `app.js` actualiza el título y textos en el navegador, los bots de **WhatsApp, Facebook y Google** leen el HTML estático sin ejecutar JavaScript. Antes de publicar, actualiza en el `<head>` de `index.html`:
- `<title>` y `<meta name="description">`
- `<meta property="og:site_name">`, `og:title`, `og:description`, `og:url` y `og:image` (URL absoluta `https://...`)
- `<meta name="twitter:title">`, `twitter:description` y `twitter:image`

### Paso 6. Cargar los productos iniciales en `productos.js`
Reemplaza los 4 productos de ejemplo (y borra `img/producto-destacado/` cuando cargues el catálogo real) siguiendo las reglas de la Parte 2.

---

## Parte 2: Estructura de Imágenes, `optimizar_imagenes.py` y Flujo `/actualizar-catalogo`

### 1. Estructura de subcarpetas por producto y variantes en `img/`
Cada producto del catálogo tiene su propia subcarpeta dentro de `img/` con nombre en **minúsculas, sin espacios, sin tildes ni letra `ñ`** (formato slug). Si un producto tiene variantes de color, acabado o diseño, crea una subcarpeta adicional por cada variante dentro de la carpeta del producto (`img/<producto>/<variante>/`):

```text
img/
├── brand/                    # Exclusiva para logos, favicon y portada OG (no se toca)
├── producto-destacado/       # Producto estándar (sin variantes)
│   ├── 1.webp
│   └── 2.webp
├── mesa-comedor-roble/       # Producto con variantes (subcarpetas por color/acabado)
│   ├── natural/
│   │   ├── 1.webp
│   │   └── 2.webp
│   └── nogal-oscuro/
│       ├── 1.webp
│       ├── 2.webp
│       └── 3.webp
└── lampara-artesanal/
    └── 1.webp
```

- **Regla de nombres (compatibilidad Linux/Netlify):** usa siempre minúsculas y guiones `-` tanto para `<producto>` como para `<variante>` (ej. `img/chaqueta-urbana/azul-marino/1.webp`). Evita espacios, tildes y `ñ`.
- Si recibes fotos nuevas del cliente (`.jpg`, `.jpeg` o `.png`, desde WhatsApp o cámara), colócalas directamente en `img/<producto>/` o en `img/<producto>/<variante>/` y ejecuta `optimizar_imagenes.py`.

### 2. Optimización recursiva a `.webp` (`optimizar_imagenes.py`)
Requisitos: Python 3 con Pillow instalado (`pip install pillow`).

Ejecuta desde la raíz del proyecto:

```powershell
python optimizar_imagenes.py
```

¿Qué hace automáticamente el script?
1. Recorre **recursivamente** todas las subcarpetas de productos dentro de `img/` (incluyendo `img/<producto>/<variante>/`), omitiendo siempre `img/brand/` y cualquier archivo suelto ubicado directamente en la raíz de `img/`.
2. Busca cualquier archivo `.jpg`, `.jpeg` o `.png`.
3. Corrige la orientación EXIF de celulares y cámaras.
4. Redimensiona proporcionalmente a un **ancho máximo de `1200px`** (sin agrandar fotos más pequeñas).
5. Convierte y guarda cada foto en formato **`.webp`** con **calidad `82`** (conservando transparencia si aplica).
6. **Elimina automáticamente los archivos originales pesados** una vez confirmada la creación exitosa del `.webp`, mostrando en consola el ahorro de peso total.

### 3. Formato multi-imagen (`imagenes: [...]`) en `productos.js`
Cada producto usa el arreglo `imagenes` con las rutas exactas de sus archivos `.webp`:

```js
imagenes: [
  "img/producto-destacado/1.webp",
  "img/producto-destacado/2.webp",
],
```

Comportamiento automático en la web:
- **1 foto (`imagenes: ["img/carpeta/1.webp"]`):** muestra la foto principal en la tarjeta y en el modal, sin controles innecesarios.
- **2 o más fotos (`imagenes: [".../1.webp", ".../2.webp", ...]`):**
  - En la **tarjeta del catálogo** aparece el badge discreto de cantidad de fotos (`1/2`, `1/3`, etc.) en la esquina inferior izquierda.
  - En el **modal de detalle** se activan automáticamente:
    - Flechas de navegación **`‹`** y **`›`** (y soporte de teclado con `ArrowLeft` / `ArrowRight` + `Escape`).
    - Contador dinámico (`1/N`).
    - **Fila de miniaturas clicables** debajo de la imagen principal.
    - **Deslizamiento táctil (swipe)** izquierda/derecha en teléfonos móviles.
- **Sin fotos aún (`imagenes: []`):** muestra el respaldo vectorial SVG definido en `placeholderTipo` (`"producto"`, `"paquete"`, `"servicio"`, `"estrella"`) con 0 errores 404.
- **Compatibilidad retroactiva:** si algún proyecto antiguo aún usa `imagen: "..."` (en singular), `app.js` lo reconoce automáticamente sin romperse.

### 4. Selector opcional de variantes de color/acabado (`variantes: [...]`)
Cualquier producto de `productos.js` puede declarar de forma **opcional** el arreglo `variantes` cuando existan varios colores, acabados, diseños, tallas o estilos con fotografías propias en `img/<producto>/<variante>/`. Los productos sin el campo `variantes` siguen funcionando exactamente igual con `imagenes: [...]`.

1. **Etiqueta configurable en `config.js`:**
   En `CONFIG_NEGOCIO.catalogo.etiquetaVariante` (por defecto `"Color"`), define el término propio del negocio (`"Acabado"`, `"Diseño"`, `"Talla"`, `"Estilo"`, etc.) sin modificar `app.js`:
   ```js
   catalogo: {
     // ...
     etiquetaVariante: "Color", // Ej.: "Acabado", "Diseño", "Talla", "Estilo"
   }
   ```

2. **Formato opcional `variantes` en `productos.js`:**
   ```js
   imagenes: [
     "img/mesa-comedor-roble/natural/1.webp",
     "img/mesa-comedor-roble/natural/2.webp",
   ],
   variantes: [
     {
       nombre: "Natural",
       hex: "#C8A97E",
       imagenes: [
         "img/mesa-comedor-roble/natural/1.webp",
         "img/mesa-comedor-roble/natural/2.webp",
       ],
     },
     {
       nombre: "Nogal Oscuro",
       hex: "#4B3621",
       imagenes: [
         "img/mesa-comedor-roble/nogal-oscuro/1.webp",
         "img/mesa-comedor-roble/nogal-oscuro/2.webp",
         "img/mesa-comedor-roble/nogal-oscuro/3.webp",
       ],
     },
   ],
   ```
   - `nombre`: texto visible junto a los swatches, en el modal, en WhatsApp y en el buscador.
   - `hex`: código hexadecimal (`#RGB` o `#RRGGBB`) que pinta el círculo del swatch (si se omite o es inválido, hereda `--primary` desde `:root`).
   - `imagenes`: arreglo con las rutas `.webp` propias de esa variante dentro de `img/<producto>/<variante>/`.

3. **Comportamiento automático en la web:**
   - **Tarjetas del catálogo (2 o más variantes):** muestra swatches clicables accesibles (`aria-label`, `aria-pressed`, estado activo con anillo derivado únicamente de las variables de `:root` en `styles.css`). Al hacer clic cambia la foto visible, actualiza el badge `1/N` (ocultándolo si la variante solo tiene 1 foto) y actualiza el enlace de WhatsApp **sin abrir el modal**.
   - **Modal de detalle:** muestra `<etiquetaVariante>: <nombre>` junto a los swatches; al cambiar de variante reinicia la galería completa en la foto 1 (imagen principal, miniaturas, contador y flechas/swipe) y sincroniza la selección con la tarjeta del catálogo.
   - **WhatsApp (tarjeta y modal):** incluye automáticamente `<etiquetaVariante>: <nombre>` en el mensaje prellenado cuando el producto tiene variantes (tanto con precio definido como con `precio: null`).
   - **Buscador en tiempo real:** indexa también los nombres de todas las variantes para encontrar productos por color, acabado o estilo.
   - **Google Sheets (`sincronizar_sheets.py`):** conserva intacto el campo `variantes` de cada producto (al igual que `imagenes`, `id`, `encuadre`, `ajuste` y `placeholderTipo`), formateándolo en JS limpio y validándolo con `node --check`.

### 5. Soporte para productos sin precio (`precio: null` o `0`)
El campo `precio` es totalmente opcional y soporta dos modos:

- **Sin precio público (`precio: null`, `precio: 0` o `precio: ""`):**
  - La tarjeta y el modal muestran la etiqueta tipo píldora **"Consultar precio"** (configurable en `CONFIG_NEGOCIO.catalogo.textoConsultarPrecio`).
  - El botón principal cambia automáticamente a **"Cotizar por WhatsApp"**.
  - El mensaje prellenado de WhatsApp se genera como: `"Hola, me interesa cotizar: [Nombre del producto]"` (o `"Hola, me interesa cotizar: [Nombre del producto] ([etiquetaVariante]: [Variante])"` si el producto tiene variantes).
- **Con precio definido (`precio: "$85.000 COP"` o número `85000`):**
  - Si es texto, se muestra tal cual; si es número positivo, se formatea automáticamente en pesos colombianos (`$85.000 COP`).
  - El botón muestra **"Consultar por WhatsApp"** con el mensaje prellenado configurado en `config.js` (incluyendo referencia, variante activa si aplica y precio).

### 6. Buscador en tiempo real combinado con filtros por categoría
La plantilla incluye de fábrica una **barra de búsqueda responsiva** sobre los botones de categoría del catálogo (`placeholder`: `"Buscar producto, categoría o referencia..."`), sin requerir configuración adicional por cliente:

- **Filtrado instantáneo tolerante a mayúsculas y tildes:** normaliza el texto con `NFD` (`normalizarTexto`) para que escribir con o sin tildes o mayúsculas encuentre las coincidencias exactas.
- **Búsqueda multi-campo y multi-palabra:** filtra simultáneamente por **nombre, categoría, descripción, especificaciones, referencia, nombres de variantes** y etiqueta destacada.
- **Combinación con categorías:** el buscador trabaja en conjunto con la categoría seleccionada en `#filter-bar` y actualiza dinámicamente el contador de resultados (`Mostrando X de Y ...`).
- **Limpieza rápida y estado vacío amigable:** incluye botón rápido `×` y soporte de tecla `Escape` para limpiar la consulta; si no hay coincidencias, muestra un estado vacío con botón **Restablecer filtros**.
- **Herencia automática de marca:** los estilos del buscador y del estado vacío usan exclusivamente las variables derivadas de `:root` en `styles.css`, adaptándose a los colores y tipografías de cada cliente.

### 7. Regla permanente: Workflow `/actualizar-catalogo`
El archivo `.agent/workflows/actualizar-catalogo.md` automatiza las actualizaciones recurrentes del catálogo. Cada vez que pidas **revisar `img/`**, **actualizar lo nuevo** o ejecutes **`/actualizar-catalogo`**, el asistente seguirá estos pasos:

1. Ejecutar `python optimizar_imagenes.py` en la raíz del proyecto para convertir recursivamente `.jpg`/`.jpeg`/`.png` dentro de `img/<producto>/` e `img/<producto>/<variante>/` a `.webp` y eliminar los originales (omitiendo `img/brand/` y archivos en la raíz de `img/`).
2. Auditar todas las subcarpetas de productos y subcarpetas de variantes dentro de `img/` (ignorando `img/brand/`) contra `productos.js`.
3. **Productos existentes:** agregar al arreglo `imagenes: [...]` o al arreglo `variantes: [{ nombre, hex, imagenes }]` cualquier `.webp` o subcarpeta de variante nueva encontrada (en orden natural `1.webp`, `2.webp`, ...).
4. **Subcarpetas nuevas:** inspeccionar visualmente las fotos `.webp` y crear el nuevo objeto en `productos.js` con `id` incremental, `referencia` correlativa, `nombre`, `categoria` (los botones de filtro se generan solos), `especificaciones`, `descripcion`, `imagenes: [...]`, `variantes: [...]` (si tiene subcarpetas `img/<producto>/<variante>/`), `encuadre` o `ajuste: "contain"` (para fotos verticales altas) y `precio: null` por defecto (salvo que indiques otro precio).
5. Validar sintaxis y rutas antes de entregar o desplegar.

---

## Plantilla Copiable para `productos.js`

```js
  {
    id: 5,
    referencia: "PROD-005",
    nombre: "Nombre Claro del Producto",
    categoria: "Destacados",
    especificaciones: {
      Presentación: "Estándar",
      Disponibilidad: "En stock",
      Garantía: "Directa en tienda",
    },
    precio: null, // null o 0 = "Consultar precio" + "Cotizar por WhatsApp" | Ej. con precio: "$95.000 COP" o 95000
    destacado: "Nuevo",
    descripcion:
      "Descripción clara en 2 o 3 líneas destacando el valor diferencial, calidad y beneficio principal para el cliente.",
    imagenes: [
      "img/nombre-claro-del-producto/1.webp",
      "img/nombre-claro-del-producto/2.webp",
    ],
    // Opcional: agrega `variantes` solo si el producto tiene 2 o más colores/acabados/diseños con fotos propias
    // variantes: [
    //   {
    //     nombre: "Claro",
    //     hex: "#D6C5B3",
    //     imagenes: ["img/nombre-claro-del-producto/claro/1.webp"],
    //   },
    //   {
    //     nombre: "Oscuro",
    //     hex: "#2F2A26",
    //     imagenes: [
    //       "img/nombre-claro-del-producto/oscuro/1.webp",
    //       "img/nombre-claro-del-producto/oscuro/2.webp",
    //     ],
    //   },
    // ],
    encuadre: "center 50%",
    ajuste: "cover", // Cambia a "contain" si la foto es vertical alta y no debe recortarse
    placeholderTipo: "producto", // "producto" | "paquete" | "servicio" | "estrella"
  },
```

---

## Validación y Publicación

Antes de hacer `git push` para desplegar en producción:

1. **Verifica sintaxis de los archivos JavaScript:**
   ```powershell
   node --check config.js
   node --check productos.js
   node --check app.js
   ```
2. **Verifica rutas de imágenes:** confirma que cada ruta dentro de `imagenes: [...]` y `variantes[*].imagenes` en `productos.js` exista exactamente igual (respetando minúsculas/mayúsculas) dentro de `img/`.
3. **Prueba en navegador (escritorio y móvil):**
   - Consola del navegador limpia (0 errores JS y 0 imágenes 404).
   - Buscador en tiempo real (con/sin tildes, mayúsculas y búsqueda por nombre, categoría, descripción, especificaciones, referencia y nombres de variantes) combinado con filtros por categoría, botón rápido `×`, tecla `Escape` y botón **Restablecer filtros** en el estado vacío.
   - Swatches de variantes en tarjetas (cambia foto, badge `1/N` y enlace de WhatsApp sin abrir el modal) y en el modal (`<etiquetaVariante>: <nombre>`, reinicio de galería en foto 1 y sincronización con la tarjeta).
   - Badge `1/N` en tarjetas multi-foto, modal con flechas `‹` / `›`, miniaturas clicables, swipe móvil y botones de WhatsApp (`Consultar por WhatsApp` / `Cotizar por WhatsApp`).
4. **Publica cambios:**
   ```powershell
   git add index.html styles.css config.js productos.js app.js optimizar_imagenes.py .agent/ img/ INSTRUCCIONES_CATALOGO.md
   git commit -m "Actualizacion de catalogo"
   git push origin main
   ```

---

## Módulo Opcional: Gestión Masiva desde Google Sheets y Publicación en 1 Clic (Netlify Build Hook)

Este módulo permite que un cliente administre **precios, disponibilidad (`activo` / `agotado` / `oculto`), descripciones, categorías y especificaciones dinámicas** directamente desde una hoja de **Google Sheets** y publique los cambios en su web con **1 solo clic**, sin tocar código ni fotografías.

> **Desactivado por defecto:** En la plantilla maestra viene `netlify.toml.example` (no `netlify.toml`) y `SHEETS_CSV_URL = ""` en `sincronizar_sheets.py` (si está vacía, el script muestra un aviso y sale con código `0`). Así, los clientes que **no** utilicen Google Sheets despliegan de forma instantánea sin ejecutar pasos extra.

### Paso 1. Exportar el inventario base desde `productos.js`
Una vez cargado el catálogo inicial del cliente en `productos.js`, ejecuta desde la raíz del proyecto:

```powershell
python exportar_sheets.py
```

- Genera `inventario_base.csv` en codificación **`utf-8-sig`** (compatible con tildes y `ñ` en Google Sheets y Excel) y está ignorado por Git en `.gitignore`.
- Incluye las 7 columnas base (`referencia,nombre,categoria,precio,destacado,estado,descripcion`) **más columnas dinámicas** generadas automáticamente con todas las claves de `especificaciones` presentes en el catálogo de ese cliente (funciona igual para mueblerías, restaurantes, hoteles, ferreterías o tiendas).
- Si un producto tiene `precio: null` o `0`, la celda se exporta vacía; `estado` se exporta como `activo` (u `oculto` si `activo: false`).

### Paso 2. Subir a Google Sheets y publicar la hoja como CSV
1. Abre [Google Sheets](https://sheets.google.com), crea una hoja nueva y elige **Archivo → Importar → Subir → selecciona `inventario_base.csv`** (reemplazar hoja actual, detectar separador automáticamente).
2. Reglas para editar la hoja (compártelas con el cliente):
   - **`referencia`**: **no modificar** los códigos existentes, ya que vinculan cada fila con sus fotos (`imagenes`), `variantes`, `id`, `encuadre`, `ajuste` y `placeholderTipo` en `productos.js`.
   - **`precio`**: déjalo vacío o en `0` para mostrar *"Consultar precio"* + *"Cotizar por WhatsApp"*. Acepta números simples (`85000`), separadores de miles o apóstrofe colombiano (`1'400.000`, `1.400.000`, `$1'400.000` → se convierten en número entero protegiendo los ceros `.000`) o textos personalizados (`Desde $85.000`).
   - **`estado`**: escribe `activo` para mostrar el producto en el catálogo, buscador, filtros y modal; escribe `agotado`, `oculto` o `inactivo` para ocultarlo (`activo: false`) sin borrar sus fotos ni su ficha.
   - **Columnas dinámicas de `especificaciones`**: edita libremente cualquier columna adicional (las celdas vacías conservan el valor actual y no crean campos vacíos).
3. Publica la hoja en formato CSV:
   - Ve a **Archivo → Compartir → Publicar en la web**.
   - Selecciona únicamente la pestaña del inventario (no todo el documento) y cambia el formato a **Valores separados por comas (.csv)**.
   - Haz clic en **Publicar** y copia la URL resultante (termina en `output=csv`).

### Paso 3. Pegar `SHEETS_CSV_URL` y probar en local
1. Abre `sincronizar_sheets.py` y pega la URL copiada en la constante superior:
   ```python
   SHEETS_CSV_URL = "https://docs.google.com/spreadsheets/d/e/TU_ID_PUBLICADO/pub?gid=0&single=true&output=csv"
   ```
2. Ejecuta una prueba local para confirmar la descarga UTF-8, el parseo y la validación automática con `node --check`:
   ```powershell
   python sincronizar_sheets.py
   node --check productos.js
   node --check app.js
   ```
   El script descarga el CSV con reintentos ante fallos temporales de red, verifica que Google Sheets no haya devuelto HTML, conserva intactos los comentarios iniciales de `productos.js`, `id`, `imagenes`, `variantes`, `encuadre`, `ajuste` y `placeholderTipo`, y valida la sintaxis antes de sobrescribir `productos.js`.

### Paso 4. Activar la sincronización automática en Netlify (`netlify.toml`)
1. Renombra el archivo `netlify.toml.example` a **`netlify.toml`**:
   ```toml
   "$schema" = "https://open-api.netlify.com/netlify.schema.json"

   [build]
     command = "python3 sincronizar_sheets.py"
     publish = "."
   ```
2. Sube los cambios al repositorio del cliente (`git add netlify.toml sincronizar_sheets.py productos.js`, `git commit`, `git push origin main`) y confirma en el panel de Netlify que el despliegue ejecute `python3 sincronizar_sheets.py` con éxito.

### Paso 5. Crear el Build Hook en Netlify
1. En el panel de Netlify del cliente, ve a **Site configuration → Build & deploy → Continuous deployment → Build hooks**.
2. Haz clic en **Add build hook**:
   - **Build hook name:** `Actualizacion desde Google Sheets`
   - **Branch to build:** `main`
3. Guarda y copia la URL generada (`https://api.netlify.com/build_hooks/...`).

### Paso 6. Instalar el menú de publicación en 1 clic (`"Zima Estudio"` → `"Actualizar página web"`)
1. Dentro de la hoja de Google Sheets del cliente, abre **Extensiones → Apps Script**.
2. Borra el contenido inicial del editor, pega el siguiente código y reemplaza `PEGA_AQUI_LA_URL_DEL_BUILD_HOOK_DE_NETLIFY` por la URL obtenida en el Paso 5:

```javascript
/**
 * Menú personalizado de publicación en 1 clic para clientes de Zima Estudio.
 * Dispara el Netlify Build Hook, que ejecuta `python3 sincronizar_sheets.py`
 * y publica el catálogo actualizado automáticamente en ~1-2 minutos.
 */
const NETLIFY_BUILD_HOOK_URL = "PEGA_AQUI_LA_URL_DEL_BUILD_HOOK_DE_NETLIFY";

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("Zima Estudio")
    .addItem("Actualizar página web", "publicarCambiosEnWeb")
    .addToUi();
}

function publicarCambiosEnWeb() {
  const ui = SpreadsheetApp.getUi();

  if (
    !NETLIFY_BUILD_HOOK_URL ||
    NETLIFY_BUILD_HOOK_URL.indexOf("https://api.netlify.com/build_hooks/") !== 0
  ) {
    ui.alert(
      "Configuración pendiente",
      "Falta configurar la URL válida del Build Hook de Netlify en Apps Script.",
      ui.ButtonSet.OK
    );
    return;
  }

  const confirmacion = ui.alert(
    "Actualizar página web",
    "¿Deseas publicar en la página web los cambios actuales de precios, textos y disponibilidad?",
    ui.ButtonSet.YES_NO
  );

  if (confirmacion !== ui.Button.YES) {
    return;
  }

  try {
    const respuesta = UrlFetchApp.fetch(NETLIFY_BUILD_HOOK_URL, {
      method: "post",
      muteHttpExceptions: true,
    });
    const codigo = respuesta.getResponseCode();

    if (codigo >= 200 && codigo < 300) {
      ui.alert(
        "¡Actualización enviada!",
        "Tu página web se está actualizando con los datos de esta hoja. Los cambios serán visibles en 1 a 2 minutos.",
        ui.ButtonSet.OK
      );
    } else {
      ui.alert(
        "No se pudo iniciar la actualización",
        "Netlify respondió con código HTTP " +
          codigo +
          ". Verifica la URL del Build Hook o intenta nuevamente en unos segundos.",
        ui.ButtonSet.OK
      );
    }
  } catch (error) {
    ui.alert(
      "Error de conexión",
      "Ocurrió un error al conectar con Netlify: " + error.message,
      ui.ButtonSet.OK
    );
  }
}
```

3. Guarda el proyecto en Apps Script (ej. `Publicador Web Zima Estudio`), recarga la hoja de Google Sheets y aparecerá el menú **`Zima Estudio` → `Actualizar página web`** en la barra superior.
4. La **primera vez** que se haga clic en **Actualizar página web**, Google pedirá autorizar el script (elegir cuenta → *Configuración avanzada* → *Ir a Publicador Web Zima Estudio* → *Permitir*). Desde entonces, cada actualización será en 1 clic.

### Convivencia con fotos nuevas (`/actualizar-catalogo`)
- Para **cambios de precios, textos, especificaciones o agotar/reactivar productos**: el cliente edita Google Sheets y pulsa **Zima Estudio → Actualizar página web**.
- Para **subir fotos nuevas o crear productos nuevos**: el equipo ejecuta el flujo normal `/actualizar-catalogo`, publica en GitHub/Netlify y (si desea actualizar la plantilla de filas) corre `python exportar_sheets.py` para copiar las filas nuevas a la hoja del cliente.
