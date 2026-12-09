"""
Exportador inicial de inventario a CSV para Google Sheets — Plantilla Maestra de Agencia.

Lee el arreglo `PRODUCTOS` desde `productos.js` (mediante Node.js `vm` para un parseo
exacto sin errores) y genera `inventario_base.csv` en la raíz del proyecto con
codificación UTF-8 con BOM (`utf-8-sig`) para que Google Sheets y Excel lean
tildes y la letra `ñ` correctamente.

Columnas base:
    referencia,nombre,categoria,precio,destacado,estado,descripcion
Más columnas dinámicas generadas automáticamente a partir de todas las claves
presentes en el objeto `especificaciones` de cada producto del catálogo.

Uso:
    python exportar_sheets.py
"""

from __future__ import annotations

import csv
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
PRODUCTOS_JS = ROOT_DIR / "productos.js"
OUTPUT_CSV = ROOT_DIR / "inventario_base.csv"

COLUMNAS_BASE = [
    "referencia",
    "nombre",
    "categoria",
    "precio",
    "destacado",
    "estado",
    "descripcion",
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
    """Garantiza salida UTF-8 en consolas Windows y entornos CI Linux."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


def normalizar_clave(texto: str) -> str:
    """Elimina tildes, colapsa espacios y pasa a minúsculas para deduplicar encabezados."""
    sin_tildes = "".join(
        ch
        for ch in unicodedata.normalize("NFD", str(texto or ""))
        if unicodedata.category(ch) != "Mn"
    )
    return re.sub(r"\s+", " ", sin_tildes).strip().lower()


def cargar_productos_desde_js(ruta_js: Path) -> list[dict]:
    """Evalúa `productos.js` con Node.js (`vm`) en un contexto aislado y devuelve `PRODUCTOS`."""
    if not ruta_js.is_file():
        raise FileNotFoundError(f"No se encontró el archivo: {ruta_js}")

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

    datos = json.loads(resultado.stdout)
    if not isinstance(datos, list):
        raise ValueError("La constante PRODUCTOS en productos.js no es un arreglo válido.")
    return datos


def formatear_precio_csv(precio: object) -> str:
    """Devuelve cadena vacía si `precio` es null/0; en caso contrario su representación."""
    if precio is None:
        return ""
    if isinstance(precio, (int, float)):
        if precio <= 0:
            return ""
        return str(int(precio)) if float(precio).is_integer() else str(precio)
    texto = str(precio).strip()
    if texto == "" or texto == "0":
        return ""
    return texto


def detectar_columnas_especificaciones(productos: list[dict]) -> list[tuple[str, str]]:
    """
    Recopila dinámicamente todas las claves únicas de `especificaciones` presentes
    en `PRODUCTOS`, conservando el orden de aparición y evitando colisiones con
    las columnas base.

    Devuelve una lista de pares `(clave_normalizada, nombre_columna_csv)`.
    """
    base_normalizadas = {normalizar_clave(col) for col in COLUMNAS_BASE}
    base_normalizadas.add("ref")

    vistas: set[str] = set()
    columnas_dinamicas: list[tuple[str, str]] = []

    for prod in productos:
        specs = prod.get("especificaciones")
        if not isinstance(specs, dict):
            continue
        for clave in specs.keys():
            nombre_limpio = str(clave or "").strip()
            if not nombre_limpio:
                continue
            clave_norm = normalizar_clave(nombre_limpio)
            if not clave_norm or clave_norm in base_normalizadas or clave_norm in vistas:
                continue
            vistas.add(clave_norm)
            columnas_dinamicas.append((clave_norm, nombre_limpio))

    return columnas_dinamicas


def exportar_csv(productos: list[dict], ruta_csv: Path) -> tuple[int, list[str]]:
    """Escribe `inventario_base.csv` en codificación `utf-8-sig`."""
    specs_dinamicas = detectar_columnas_especificaciones(productos)
    columnas_csv = COLUMNAS_BASE + [nombre_col for _, nombre_col in specs_dinamicas]

    with ruta_csv.open("w", encoding="utf-8-sig", newline="") as archivo:
        escritor = csv.DictWriter(archivo, fieldnames=columnas_csv)
        escritor.writeheader()

        for prod in productos:
            activo = prod.get("activo", True)
            estado = "oculto" if activo is False else "activo"

            fila: dict[str, str] = {
                "referencia": str(prod.get("referencia") or "").strip(),
                "nombre": str(prod.get("nombre") or "").strip(),
                "categoria": str(prod.get("categoria") or "").strip(),
                "precio": formatear_precio_csv(prod.get("precio")),
                "destacado": str(prod.get("destacado") or "").strip(),
                "estado": estado,
                "descripcion": str(prod.get("descripcion") or "").strip(),
            }

            # Mapa normalizado de especificaciones del producto actual
            specs_prod_norm: dict[str, str] = {}
            specs = prod.get("especificaciones")
            if isinstance(specs, dict):
                for k, v in specs.items():
                    k_norm = normalizar_clave(k)
                    if k_norm and v is not None:
                        specs_prod_norm[k_norm] = str(v).strip()

            for clave_norm, nombre_col in specs_dinamicas:
                fila[nombre_col] = specs_prod_norm.get(clave_norm, "")

            escritor.writerow(fila)

    return len(productos), columnas_csv


def main() -> int:
    configurar_consola_utf8()
    try:
        productos = cargar_productos_desde_js(PRODUCTOS_JS)
        total, columnas = exportar_csv(productos, OUTPUT_CSV)
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1

    print(f"[OK] Exportados {total} productos a {OUTPUT_CSV.name} (codificación UTF-8-SIG).")
    print(f"Columnas ({len(columnas)}): {', '.join(columnas)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
