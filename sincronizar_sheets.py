"""
Sincronizador de inventario desde Google Sheets hacia `productos.js`
— Plantilla Maestra de Agencia.

Descarga la hoja publicada en formato CSV (UTF-8) desde Google Sheets usando
únicamente la librería estándar de Python (`urllib` + `csv`), actualiza precios,
textos, disponibilidad (`activo: true/false`) y columnas dinámicas dentro de
`especificaciones` emparejando por `referencia`.

Conserva intactos los comentarios iniciales de `productos.js`, así como `id`,
`imagenes`, `variantes`, `encuadre`, `ajuste` y `placeholderTipo`. Antes de
sobrescribir `productos.js`, valida la sintaxis generada con `node --check`.

Si `SHEETS_CSV_URL` está vacía (clientes que no usan Google Sheets), imprime un
aviso claro y finaliza con código 0 para no romper despliegues.

Uso:
    python sincronizar_sheets.py
    python sincronizar_sheets.py --csv inventario_base.csv   # (opcional: prueba local)
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import os
import re
import subprocess
import sys
import tempfile
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
PRODUCTOS_JS = ROOT_DIR / "productos.js"

# Pega aquí la URL publicada en formato CSV de Google Sheets para activar la sincronización.
# Déjala vacía ("") en proyectos que no utilicen Google Sheets.
SHEETS_CSV_URL = ""

COLUMNAS_BASE_RESERVADAS = {
    "referencia",
    "ref",
    "nombre",
    "categoria",
    "precio",
    "destacado",
    "estado",
    "descripcion",
}

ESTADOS_INACTIVOS = {
    "agotado",
    "oculto",
    "inactivo",
    "desactivado",
    "pausado",
    "vendido",
    "no",
    "false",
    "0",
}

ORDEN_CLAVES_PRODUCTO = [
    "id",
    "referencia",
    "nombre",
    "categoria",
    "especificaciones",
    "precio",
    "activo",
    "destacado",
    "descripcion",
    "imagenes",
    "imagen",
    "variantes",
    "encuadre",
    "ajuste",
    "placeholderTipo",
]

NODE_LOADER_SCRIPT = r"""
const fs = require("fs");
const vm = require("vm");

const filePath = process.argv[1];
const code = fs.readFileSync(filePath, "utf8");
const context = {};
vm.runInNewContext(
  code + "\n;this.__EXPORT__ = typeof PRODUCTOS !== 'undefined' ? PRODUCTOS : [];",
  context
);
process.stdout.write(JSON.stringify(context.__EXPORT__));
"""


def configurar_consola_utf8() -> None:
    """Garantiza salida UTF-8 en consolas Windows y entornos CI Linux (Netlify)."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def normalizar_clave(texto: str) -> str:
    """Elimina tildes, colapsa espacios y pasa a minúsculas para comparar encabezados/estados."""
    sin_tildes = "".join(
        ch
        for ch in unicodedata.normalize("NFD", str(texto or ""))
        if unicodedata.category(ch) != "Mn"
    )
    return re.sub(r"\s+", " ", sin_tildes).strip().lower()


def cargar_productos_js(ruta_js: Path) -> tuple[str, list[dict]]:
    """
    Lee `productos.js` devolviendo:
    - `prefijo`: comentarios iniciales exactos antes de `const PRODUCTOS = [` (sin modificar).
    - `productos`: arreglo `PRODUCTOS` parseado fielmente con Node.js (`vm`).
    """
    if not ruta_js.is_file():
        raise FileNotFoundError(f"No se encontró el archivo: {ruta_js}")

    contenido = ruta_js.read_text(encoding="utf-8")
    match = re.search(r"const\s+PRODUCTOS\s*=\s*\[", contenido)
    if not match:
        raise ValueError("No se encontró la declaración `const PRODUCTOS = [` en productos.js.")

    prefijo = contenido[: match.start()]

    try:
        resultado = subprocess.run(
            ["node", "-e", NODE_LOADER_SCRIPT, str(ruta_js)],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
    except FileNotFoundError as exc:
        raise RuntimeError(
            "Node.js no está instalado o no se encuentra en el PATH del sistema."
        ) from exc
    except subprocess.CalledProcessError as exc:
        detalle = (exc.stderr or exc.stdout or "").strip()
        raise RuntimeError(f"Error al leer productos.js con Node.js: {detalle}") from exc

    productos = json.loads(resultado.stdout)
    if not isinstance(productos, list):
        raise ValueError("PRODUCTOS no es un arreglo válido en productos.js.")

    return prefijo, productos


def descargar_csv_remoto(url: str, intentos: int = 3, espera_segundos: float = 2.0) -> str:
    """Descarga el CSV en UTF-8 con reintentos ante fallos temporales de red y detección HTML."""
    peticion = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Zima-Estudio-Sheets-Sync/1.0",
            "Accept": "text/csv,text/plain;q=0.9,*/*;q=0.8",
            "Cache-Control": "no-cache",
        },
    )

    ultimo_error: Exception | None = None
    for intento in range(1, intentos + 1):
        try:
            with urllib.request.urlopen(peticion, timeout=30) as respuesta:
                raw_bytes = respuesta.read()
            break
        except urllib.error.HTTPError as exc:
            ultimo_error = exc
            es_temporal = exc.code >= 500 or exc.code == 429
            if es_temporal and intento < intentos:
                time.sleep(espera_segundos)
                continue
            raise RuntimeError(
                f"Error HTTP {exc.code} al descargar el CSV de Google Sheets ({exc.reason}). "
                "Verifica que la hoja siga publicada en la web como CSV."
            ) from exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            ultimo_error = exc
            if intento < intentos:
                time.sleep(espera_segundos)
                continue
            detalle = getattr(exc, "reason", str(exc))
            raise RuntimeError(
                f"Fallo temporal de red al descargar el CSV de Google Sheets ({detalle}). "
                "Verifica la conexión a internet o reintenta el despliegue en unos instantes."
            ) from exc
    else:
        raise RuntimeError(
            f"No se pudo descargar el CSV de Google Sheets tras {intentos} intentos: {ultimo_error}"
        )

    try:
        texto_csv = raw_bytes.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise RuntimeError(
            "La respuesta descargada desde Google Sheets no tiene codificación UTF-8 válida."
        ) from exc

    muestra = texto_csv.lstrip()[:128].lower()
    if muestra.startswith(("<!doctype html", "<html", "<!doctype")):
        raise RuntimeError(
            "Google Sheets devolvió una página HTML en lugar de un archivo CSV. "
            "Verifica que el enlace publicado siga activo, público y con output=csv."
        )

    return texto_csv


def parsear_csv_texto(texto_csv: str) -> tuple[list[dict[str, str]], dict[str, str]]:
    """
    Parsea un texto CSV devolviendo:
    - `filas_normalizadas`: lista de filas con claves normalizadas (sin tildes, minúsculas).
    - `encabezados_originales`: mapa `clave_normalizada -> encabezado_original` para
      conservar los nombres legibles de las columnas dinámicas de `especificaciones`.
    """
    lector = csv.DictReader(io.StringIO(texto_csv))
    if not lector.fieldnames:
        raise ValueError("El archivo CSV está vacío o no contiene encabezados.")

    encabezados_originales: dict[str, str] = {}
    for nombre in lector.fieldnames:
        if nombre is None:
            continue
        limpio = nombre.strip()
        clave_norm = normalizar_clave(limpio)
        if clave_norm and clave_norm not in encabezados_originales:
            encabezados_originales[clave_norm] = limpio

    filas_normalizadas: list[dict[str, str]] = []
    for fila in lector:
        fila_norm: dict[str, str] = {}
        for clave, valor in fila.items():
            if clave is None:
                continue
            clave_norm = normalizar_clave(clave)
            if clave_norm:
                fila_norm[clave_norm] = (valor or "").strip()
        if any(fila_norm.values()):
            filas_normalizadas.append(fila_norm)

    return filas_normalizadas, encabezados_originales


def leer_csv_fuente(origen: str) -> tuple[list[dict[str, str]], dict[str, str]]:
    """Descarga el CSV desde URL (UTF-8) o lee un archivo local y normaliza encabezados."""
    if origen.lower().startswith(("http://", "https://")):
        texto_csv = descargar_csv_remoto(origen)
    else:
        ruta_local = Path(origen)
        if not ruta_local.is_file():
            raise FileNotFoundError(f"No se encontró el archivo CSV local: {ruta_local}")
        texto_csv = ruta_local.read_text(encoding="utf-8-sig")

    return parsear_csv_texto(texto_csv)


def parsear_precio(valor_crudo: str) -> int | str | None:
    """
    Convierte la celda `precio` de Google Sheets:
    - Vacío, `0`, `$0`, `"null"` o `"consultar"` -> `None` (`null` en JS).
    - Número entero o con separadores de miles / apóstrofe colombiano
      (ej. `850000`, `1.400.000`, `1'400.000`, `1’500.000`, `$1'400.000`) -> `int`.
      Protege siempre los ceros de miles (`.000`) y solo omite decimales `.0` / `.00` / `,00`.
    - Texto con formato personalizado (ej. `Desde $85.000`) -> `str`.
    """
    texto = (valor_crudo or "").strip()
    if not texto:
        return None

    minuscula = normalizar_clave(texto)
    if minuscula in {"null", "none", "n/a", "na", "consultar", "consultar precio"}:
        return None

    # Limpia prefijo/sufijo de moneda y espacios para evaluar valores numéricos puros
    limpio = re.sub(r"(?i)\bcop\b", "", texto).strip()
    if limpio.startswith("$"):
        limpio = limpio[1:].strip()

    solo_digitos = re.sub(r"[\s.,'’]", "", limpio)
    if solo_digitos.isdigit() and int(solo_digitos) == 0:
        return None

    # Entero puro o con decimales .0 / .00 / ,00 (1 o 2 ceros, nunca .000 de miles)
    if re.fullmatch(r"\d+", limpio):
        numero = int(limpio)
        return numero if numero > 0 else None

    if re.fullmatch(r"\d+[.,]0{1,2}", limpio):
        numero = int(re.split(r"[.,]", limpio)[0])
        return numero if numero > 0 else None

    # Número con separadores de miles (puntos, comas, espacios o apóstrofes colombianos)
    # y opcionalmente decimales de 1-2 ceros al final (ej. 1'400.000, 1.500.000,00)
    match_miles = re.fullmatch(r"(\d{1,3}(?:[\s.,'’]\d{3})+)(?:[.,]0{1,2})?", limpio)
    if match_miles:
        numero = int(re.sub(r"[\s.,'’]", "", match_miles.group(1)))
        return numero if numero > 0 else None

    return texto


def parsear_estado_activo(valor_crudo: str) -> bool:
    """Devuelve `False` para estados como `agotado`, `oculto` o `inactivo`; `True` en caso contrario."""
    norm = normalizar_clave(valor_crudo)
    return norm not in ESTADOS_INACTIVOS


def obtener_celda(fila: dict[str, str], *nombres: str) -> tuple[bool, str]:
    """Busca la primera columna coincidente en la fila normalizada."""
    for nombre in nombres:
        if nombre in fila:
            return True, fila[nombre]
    return False, ""


def sincronizar_productos(
    productos: list[dict],
    filas_csv: list[dict[str, str]],
    encabezados_originales: dict[str, str] | None = None,
) -> tuple[list[dict], dict[str, list[str] | int]]:
    """
    Aplica los cambios del CSV sobre `productos` emparejando por `referencia`.
    Actualiza campos base, `precio`, `activo` y cualquier columna dinámica dentro
    de `especificaciones`, conservando intactos `id`, `imagenes`, `variantes`,
    `encuadre`, `ajuste` y `placeholderTipo`.
    """
    encabezados = encabezados_originales or {}
    columnas_especificaciones = [
        (clave_norm, encabezados.get(clave_norm, clave_norm))
        for clave_norm in encabezados.keys()
        if clave_norm not in COLUMNAS_BASE_RESERVADAS
    ]

    # Si no se pasó el mapa de encabezados, inferir columnas dinámicas desde las filas
    if not columnas_especificaciones and filas_csv:
        vistas: set[str] = set()
        for fila in filas_csv:
            for clave_norm in fila.keys():
                if clave_norm not in COLUMNAS_BASE_RESERVADAS and clave_norm not in vistas:
                    vistas.add(clave_norm)
                    columnas_especificaciones.append((clave_norm, clave_norm))

    mapa_csv: dict[str, dict[str, str]] = {}
    duplicadas_csv: list[str] = []

    for fila in filas_csv:
        _, ref = obtener_celda(fila, "referencia", "ref")
        ref_key = ref.strip().upper()
        if not ref_key:
            continue
        if ref_key in mapa_csv:
            duplicadas_csv.append(ref)
        mapa_csv[ref_key] = fila

    referencias_locales = {
        str(p.get("referencia") or "").strip().upper() for p in productos
    }
    no_encontradas_en_js = [
        ref for ref in mapa_csv.keys() if ref not in referencias_locales
    ]

    actualizados = 0
    activos = 0
    ocultos = 0
    sin_fila_en_sheets: list[str] = []

    for producto in productos:
        ref_original = str(producto.get("referencia") or "").strip()
        ref_key = ref_original.upper()

        if ref_key not in mapa_csv:
            sin_fila_en_sheets.append(ref_original or f"id:{producto.get('id')}")
            if producto.get("activo") is False:
                ocultos += 1
            else:
                activos += 1
            continue

        fila = mapa_csv[ref_key]

        # Campos de texto principales
        existe_nombre, val_nombre = obtener_celda(fila, "nombre")
        if existe_nombre and val_nombre:
            producto["nombre"] = val_nombre

        existe_cat, val_cat = obtener_celda(fila, "categoria")
        if existe_cat and val_cat:
            producto["categoria"] = val_cat

        existe_dest, val_dest = obtener_celda(fila, "destacado")
        if existe_dest:
            producto["destacado"] = val_dest

        existe_desc, val_desc = obtener_celda(fila, "descripcion")
        if existe_desc and val_desc:
            producto["descripcion"] = val_desc

        # Columnas dinámicas de `especificaciones` (solo sobrescribe/agrega si la celda tiene valor)
        if columnas_especificaciones:
            specs_actuales = producto.get("especificaciones")
            if not isinstance(specs_actuales, dict):
                specs_actuales = {}

            claves_existentes_norm = {
                normalizar_clave(k): k for k in specs_actuales.keys()
            }

            modifico_specs = False
            for clave_norm, nombre_col in columnas_especificaciones:
                if clave_norm not in fila:
                    continue
                valor_spec = fila[clave_norm]
                if not valor_spec:
                    continue
                clave_destino = claves_existentes_norm.get(clave_norm, nombre_col)
                specs_actuales[clave_destino] = valor_spec
                claves_existentes_norm[clave_norm] = clave_destino
                modifico_specs = True

            if modifico_specs or "especificaciones" in producto:
                producto["especificaciones"] = specs_actuales

        # Precio
        existe_precio, val_precio = obtener_celda(fila, "precio")
        if existe_precio:
            producto["precio"] = parsear_precio(val_precio)

        # Disponibilidad (conserva fotos, variantes, id, encuadre, ajuste y placeholderTipo intactos)
        existe_estado, val_estado = obtener_celda(fila, "estado")
        if existe_estado:
            producto["activo"] = parsear_estado_activo(val_estado)
        elif "activo" not in producto:
            producto["activo"] = True

        actualizados += 1
        if producto.get("activo") is False:
            ocultos += 1
        else:
            activos += 1

    resumen = {
        "actualizados": actualizados,
        "activos": activos,
        "ocultos": ocultos,
        "sin_fila_en_sheets": sin_fila_en_sheets,
        "no_encontradas_en_js": no_encontradas_en_js,
        "duplicadas_csv": duplicadas_csv,
    }
    return productos, resumen


def formatear_clave_js(clave: str) -> str:
    """Devuelve la clave sin comillas si es un identificador ASCII JS válido."""
    if re.fullmatch(r"[A-Za-z_$][A-Za-z0-9_$]*", clave):
        return clave
    return json.dumps(clave, ensure_ascii=False)


def formatear_valor_js(valor: object, indent: int = 4) -> str:
    """Formatea un valor Python como literal JS limpio con estilo de la plantilla."""
    if valor is None:
        return "null"
    if isinstance(valor, bool):
        return "true" if valor else "false"
    if isinstance(valor, (int, float)):
        return str(valor)
    if isinstance(valor, str):
        return json.dumps(valor, ensure_ascii=False)
    if isinstance(valor, dict):
        if not valor:
            return "{}"
        orden_variante = ("nombre", "hex", "imagenes")
        if "nombre" in valor and "imagenes" in valor:
            claves_dict = [k for k in orden_variante if k in valor] + [
                k for k in valor.keys() if k not in orden_variante
            ]
        else:
            claves_dict = list(valor.keys())
        esp = " " * (indent + 2)
        cierre = " " * indent
        elementos = ",\n".join(
            f"{esp}{formatear_clave_js(str(k))}: {formatear_valor_js(valor[k], indent + 2)}"
            for k in claves_dict
        )
        return f"{{\n{elementos},\n{cierre}}}"
    if isinstance(valor, list):
        if not valor:
            return "[]"
        if len(valor) == 1 and isinstance(valor[0], str):
            return f"[{json.dumps(valor[0], ensure_ascii=False)}]"
        esp = " " * (indent + 2)
        cierre = " " * indent
        elementos = ",\n".join(
            f"{esp}{formatear_valor_js(item, indent + 2)}" for item in valor
        )
        return f"[\n{elementos},\n{cierre}]"
    return json.dumps(valor, ensure_ascii=False)


def serializar_productos_js(prefijo: str, productos: list[dict]) -> str:
    """Reconstruye `productos.js` conservando intactos los comentarios iniciales."""
    bloques: list[str] = []

    for prod in productos:
        claves_ordenadas = [k for k in ORDEN_CLAVES_PRODUCTO if k in prod]
        claves_extra = [k for k in prod.keys() if k not in ORDEN_CLAVES_PRODUCTO]

        lineas_prop: list[str] = []
        for clave in claves_ordenadas + claves_extra:
            clave_js = formatear_clave_js(clave)
            valor_js = formatear_valor_js(prod[clave], indent=4)
            lineas_prop.append(f"    {clave_js}: {valor_js},")

        bloque = "  {\n" + "\n".join(lineas_prop) + "\n  },"
        bloques.append(bloque)

    cuerpo_array = "\n".join(bloques)
    return f"{prefijo}const PRODUCTOS = [\n{cuerpo_array}\n];\n"


def validar_sintaxis_js(codigo: str) -> None:
    """Valida el código JS generado con `node --check` sobre un archivo temporal antes de sobrescribir."""
    ruta_temporal: str | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="w",
            suffix=".js",
            prefix="productos_check_",
            encoding="utf-8",
            newline="\n",
            delete=False,
        ) as tmp:
            tmp.write(codigo)
            ruta_temporal = tmp.name

        subprocess.run(
            ["node", "--check", ruta_temporal],
            capture_output=True,
            text=True,
            encoding="utf-8",
            check=True,
        )
    except FileNotFoundError as exc:
        raise RuntimeError(
            "Node.js no está instalado o no se encuentra en el PATH del sistema."
        ) from exc
    except subprocess.CalledProcessError as exc:
        detalle = (exc.stderr or exc.stdout or "").strip()
        raise RuntimeError(
            f"El archivo productos.js generado tiene un error de sintaxis (node --check): {detalle}"
        ) from exc
    finally:
        if ruta_temporal and os.path.exists(ruta_temporal):
            try:
                os.unlink(ruta_temporal)
            except OSError:
                pass


def main() -> int:
    configurar_consola_utf8()
    parser = argparse.ArgumentParser(
        description="Sincroniza productos.js desde el CSV publicado de Google Sheets."
    )
    parser.add_argument(
        "--csv",
        default=SHEETS_CSV_URL,
        help="URL o ruta local del CSV a sincronizar (por defecto usa SHEETS_CSV_URL).",
    )
    args = parser.parse_args()

    origen_csv = (args.csv or "").strip()
    if not origen_csv:
        print(
            "[AVISO] SHEETS_CSV_URL no está configurada en sincronizar_sheets.py. "
            "Se omite la sincronización con Google Sheets y se conserva productos.js sin cambios."
        )
        return 0

    try:
        print("Leyendo catálogo actual desde productos.js...")
        prefijo, productos = cargar_productos_js(PRODUCTOS_JS)

        print("Descargando inventario desde Google Sheets...")
        filas_csv, encabezados = leer_csv_fuente(origen_csv)
        if not filas_csv:
            raise ValueError("El CSV de Google Sheets no contiene filas de productos.")

        productos_actualizados, resumen = sincronizar_productos(
            productos, filas_csv, encabezados
        )
        nuevo_codigo = serializar_productos_js(prefijo, productos_actualizados)

        validar_sintaxis_js(nuevo_codigo)
        with PRODUCTOS_JS.open("w", encoding="utf-8", newline="\n") as archivo_js:
            archivo_js.write(nuevo_codigo)
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    print("-" * 60)
    print(f"[OK] Sincronización completada en {PRODUCTOS_JS.name}")
    print(f"  - Productos sincronizados: {resumen['actualizados']} de {len(productos)}")
    print(f"  - Productos activos (visibles): {resumen['activos']}")
    print(f"  - Productos ocultos/agotados: {resumen['ocultos']}")

    if resumen["duplicadas_csv"]:
        print(
            "  [AVISO] Referencias repetidas en Google Sheets (se usó la última fila): "
            + ", ".join(resumen["duplicadas_csv"])
        )
    if resumen["sin_fila_en_sheets"]:
        print(
            "  [AVISO] Productos en productos.js sin fila en Google Sheets (se conservaron intactos): "
            + ", ".join(resumen["sin_fila_en_sheets"])
        )
    if resumen["no_encontradas_en_js"]:
        print(
            "  [AVISO] Referencias en Google Sheets que aún no existen en productos.js (omitidas): "
            + ", ".join(resumen["no_encontradas_en_js"])
        )

    return 0


if __name__ == "__main__":
    sys.exit(main())
