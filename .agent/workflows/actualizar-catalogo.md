---
description: Optimiza imágenes nuevas en img/ y actualiza automáticamente productos.js en sitios basados en la plantilla maestra
---

# Workflow `/actualizar-catalogo`

Sigue estos pasos cada vez que el usuario pida revisar `img/`, actualizar lo nuevo del catálogo o ejecute `/actualizar-catalogo`:

1. **Optimizar imágenes de productos y variantes (recursivo)**
   - Ejecuta `python optimizar_imagenes.py` desde la raíz del proyecto.
   - Verifica que todos los archivos `.jpg`, `.jpeg` y `.png` dentro de las subcarpetas de productos (`img/<producto>/`) y subcarpetas de variantes (`img/<producto>/<variante>/`) se hayan convertido a `.webp` (máximo 1200 px de ancho, calidad 82, respetando orientación EXIF) y que los originales pesados hayan sido eliminados.
   - No modifiques logos, favicon ni portadas en `img/brand/` ni archivos sueltos en la raíz de `img/`.

2. **Auditar subcarpetas de `img/` contra `productos.js`**
   - Lista todas las subcarpetas de productos dentro de `img/` (ignorando `img/brand/`), detectando tanto archivos `.webp` directos (`img/<producto>/*.webp`) como subcarpetas de variantes (`img/<producto>/<variante>/*.webp`), ordenados de forma natural (`1.webp`, `2.webp`, etc.).
   - Compara contra el arreglo `PRODUCTOS` en `productos.js`.

3. **Actualizar productos existentes (galería multi-imagen y variantes)**
   - Si una subcarpeta estándar (`img/<producto>/`) tiene nuevas fotos `.webp`, actualiza su arreglo `imagenes` agregando las rutas faltantes en orden natural (ej. `"img/nombre-producto/2.webp"`).
   - Si una carpeta de producto contiene subcarpetas de variantes (`img/<producto>/<variante>/`), actualiza o crea el campo opcional `variantes: [{ nombre, hex, imagenes }, ...]`:
     - Agrega cualquier foto `.webp` nueva a la variante correspondiente y crea nuevas entradas de variante si aparecen subcarpetas nuevas.
     - Inspecciona visualmente las fotos de cada variante para asignar un `nombre` claro y un código `hex` (`#RRGGBB`) representativo del color o acabado.
     - Mantén `imagenes` apuntando a las fotos de la variante principal como respaldo.
   - Al tener más de una foto en la galería activa, el catálogo mostrará automáticamente el badge `1/N` en la tarjeta y activará flechas (`‹` / `›`), miniaturas clicables y swipe táctil en el modal. Al tener 2 o más variantes, activará swatches clicables en tarjeta y modal, etiqueta configurable (`CONFIG_NEGOCIO.catalogo.etiquetaVariante`), WhatsApp con variante y búsqueda por nombre de variante.

4. **Registrar productos de subcarpetas nuevas**
   - Para cada subcarpeta nueva que aún no exista en `productos.js`:
     - Inspecciona visualmente las imágenes `.webp` de esa carpeta (y de sus subcarpetas `img/<producto>/<variante>/` si tiene variantes).
     - Agrega un nuevo objeto a `PRODUCTOS` con:
       - `id` incremental y `referencia` correlativa acorde a la nomenclatura del cliente (ej. `PROD-005`).
       - `nombre`: nombre comercial claro y coherente con la marca del cliente.
       - `categoria`: reutiliza una categoría existente en `productos.js` o crea una nueva coherente (los botones de filtro se generan automáticamente), salvo que el usuario indique otra.
       - `especificaciones`: objeto con pares clave-valor útiles para el rubro del cliente (ej. `Presentación`, `Disponibilidad`, `Material`, `Medidas`, `Garantía`).
       - `descripcion`: breve (2–3 líneas) y fiel a los detalles observados en las fotos.
       - `destacado` y `placeholderTipo` (`"producto"`, `"paquete"`, `"servicio"` o `"estrella"`).
       - `imagenes`: arreglo completo con las `.webp` de la subcarpeta (o las de la primera variante si usa `variantes`).
       - `variantes` *(opcional)*: si el producto tiene subcarpetas `img/<producto>/<variante>/`, incluye `variantes: [{ nombre, hex, imagenes }, ...]`.
       - `encuadre` (ej. `"center 50%"`) o `ajuste: "contain"` si la foto es vertical alta y no debe recortarse.
       - `precio: null` por defecto (salvo que el usuario haya indicado un precio específico). Cuando `precio` es `null` o `0`, la web muestra `"Consultar precio"` y el botón `"Cotizar por WhatsApp"`.

5. **Validar antes de entregar**
   - Ejecuta `node --check config.js`, `node --check productos.js` y `node --check app.js`.
   - Confirma que todas las rutas en `imagenes` y en `variantes[*].imagenes` dentro de `productos.js` existan exactamente en `img/` (respetando mayúsculas y minúsculas para compatibilidad con servidores Linux como Netlify).
   - Informa al usuario el resumen de imágenes optimizadas, fotos/variantes agregadas a productos existentes y productos nuevos incorporados. Si el usuario solicita desplegar, realiza `git add`, `git commit` y `git push origin main`.
