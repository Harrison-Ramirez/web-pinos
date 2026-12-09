"""
Optimizador recursivo de imágenes de productos — Plantilla Base de Agencia.

Recorre de forma recursiva todas las subcarpetas dentro de `img/` (incluyendo
subcarpetas de variantes como `img/<producto>/<variante>/`), omitiendo siempre
`img/brand/` y los archivos sueltos ubicados directamente en la raíz de `img/`.

Convierte cualquier archivo .jpg, .jpeg o .png a formato .webp (máximo 1200px
de ancho, calidad 82, corrigiendo orientación EXIF) y elimina los originales
pesados una vez confirmada la conversión.
"""

from pathlib import Path
from PIL import Image, ImageOps

IMG_DIR = Path(__file__).resolve().parent / "img"
CARPETAS_EXCLUIDAS = {"brand"}
EXTENSIONES_ORIGEN = {".jpg", ".jpeg", ".png"}
MAX_ANCHO = 1200
CALIDAD_WEBP = 82


def optimizar_imagen(ruta_origen: Path) -> tuple[bool, int, int]:
    """Convierte una imagen a WebP y elimina el archivo original si tiene éxito."""
    ruta_destino = ruta_origen.with_suffix(".webp")
    peso_antes = ruta_origen.stat().st_size

    with Image.open(ruta_origen) as img:
        # Respeta la orientación EXIF de cámaras y celulares
        img = ImageOps.exif_transpose(img)

        # Redimensiona proporcionalmente solo si supera MAX_ANCHO
        if img.width > MAX_ANCHO:
            nuevo_alto = round(img.height * (MAX_ANCHO / img.width))
            img = img.resize((MAX_ANCHO, nuevo_alto), Image.Resampling.LANCZOS)

        # Conserva transparencia si la imagen tiene canal alfa; si no, usa RGB
        if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
            img = img.convert("RGBA")
        elif img.mode != "RGB":
            img = img.convert("RGB")

        img.save(ruta_destino, format="WEBP", quality=CALIDAD_WEBP, method=6)

    if ruta_destino.exists() and ruta_destino.stat().st_size > 0:
        peso_despues = ruta_destino.stat().st_size
        ruta_origen.unlink()
        return True, peso_antes, peso_despues

    return False, peso_antes, 0


def formatear_bytes(num_bytes: int) -> str:
    if num_bytes < 1024:
        return f"{num_bytes} B"
    if num_bytes < 1024 * 1024:
        return f"{num_bytes / 1024:.1f} KB"
    return f"{num_bytes / (1024 * 1024):.2f} MB"


def debe_procesar_archivo(ruta: Path) -> bool:
    """Valida si un archivo dentro de `img/` debe optimizarse."""
    if not ruta.is_file() or ruta.suffix.lower() not in EXTENSIONES_ORIGEN:
        return False

    rel = ruta.relative_to(IMG_DIR)
    # Solo archivos dentro de al menos una subcarpeta de producto (no sueltos en la raíz de img/)
    if len(rel.parts) < 2:
        return False

    # Omite siempre img/brand/ y cualquier subcarpeta dentro de ella
    if rel.parts[0].lower() in CARPETAS_EXCLUIDAS:
        return False

    return True


def main() -> None:
    if not IMG_DIR.is_dir():
        print(f"No se encontró la carpeta de imágenes: {IMG_DIR}")
        return

    subcarpetas = sorted(
        p
        for p in IMG_DIR.iterdir()
        if p.is_dir() and p.name.lower() not in CARPETAS_EXCLUIDAS
    )
    if not subcarpetas:
        print("No se encontraron subcarpetas de productos dentro de img/.")
        return

    archivos = sorted(f for f in IMG_DIR.rglob("*") if debe_procesar_archivo(f))

    convertidas = 0
    total_antes = 0
    total_despues = 0

    for archivo in archivos:
        try:
            ok, antes, despues = optimizar_imagen(archivo)
            if ok:
                convertidas += 1
                total_antes += antes
                total_despues += despues
                ahorro = (1 - (despues / antes)) * 100 if antes > 0 else 0
                rel = archivo.relative_to(IMG_DIR)
                print(
                    f"[OK] {rel} -> {rel.with_suffix('.webp')} "
                    f"({formatear_bytes(antes)} -> {formatear_bytes(despues)}, -{ahorro:.1f}%)"
                )
        except Exception as exc:
            print(f"[ERROR] No se pudo optimizar {archivo}: {exc}")

    print("-" * 60)
    if convertidas == 0:
        print("No había imágenes .jpg/.jpeg/.png pendientes por optimizar.")
    else:
        ahorro_total = (1 - (total_despues / total_antes)) * 100 if total_antes > 0 else 0
        print(
            f"Optimización completa: {convertidas} imagen(es) convertida(s) a WebP.\n"
            f"Peso total: {formatear_bytes(total_antes)} -> {formatear_bytes(total_despues)} "
            f"(ahorro del {ahorro_total:.1f}%)."
        )


if __name__ == "__main__":
    main()
