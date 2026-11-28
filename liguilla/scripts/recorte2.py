"""Recorte limpio (v2) sobre las hojas escaladas x4.

- Fondo = blanco conectado al borde + huecos blancos encerrados que se marquen como fondo.
- Borde: alfa calculado por luminancia en la franja junto al fondo (sin halo blanco) y color
  "descontaminado" del blanco de la hoja.
- Figura = componente conexa principal (nada de cortes rectos).

Uso como módulo: recortar(hoja, caja_1x, huecos=[...], borrar=[...]) -> RGBA (np.uint8)
Uso como script: python scripts/recorte2.py huecos HOJA x0,y0,x1,y1 salida.png
   (dibuja los huecos blancos encerrados numerados, para elegir cuáles son fondo)
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

RAIZ = Path(__file__).resolve().parent.parent
X4 = RAIZ / "arte_x4"
ESC = 4
_cache: dict = {}


def hoja(n: int) -> np.ndarray:
    if n not in _cache:
        _cache[n] = np.asarray(Image.open(X4 / f"{n}.png").convert("RGB"))
    return _cache[n]


def _blanco(rgb: np.ndarray) -> np.ndarray:
    a = rgb.astype(np.int16)
    return (a.min(axis=2) > 232) & ((a.max(axis=2) - a.min(axis=2)) < 26)


def componentes_blancas(rgb: np.ndarray):
    """Etiqueta el blanco: devuelve (lab, ids_borde)."""
    lab, n = ndimage.label(_blanco(rgb))
    borde = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    return lab, n, borde


def recortar(n_hoja: int, caja: tuple, huecos: list | None = None, borrar: list | None = None, minimo: float = 0.05,
             suelo: int | None = None) -> np.ndarray:
    """caja y borrar en coordenadas de la hoja original (1x); huecos = puntos (x,y) 1x dentro de fondo encerrado;
    suelo = y (1x) a partir de la cual la sombra gris del piso se considera fondo."""
    x0, y0, x1, y1 = [v * ESC for v in caja]
    rgb = hoja(n_hoja)[y0:y1, x0:x1].copy()
    for (bx0, by0, bx1, by1) in borrar or []:
        rgb[max(0, by0 * ESC - y0):max(0, by1 * ESC - y0), max(0, bx0 * ESC - x0):max(0, bx1 * ESC - x0)] = 255
    if suelo is not None:
        a = rgb.astype(np.int16)
        lum = a.mean(axis=2)
        sombra = (lum > 150) & ((a.max(axis=2) - a.min(axis=2)) < 40)
        sombra[: max(0, suelo * ESC - y0)] = False
        rgb[sombra] = 255
    lab, n, borde = componentes_blancas(rgb)
    ids = set(borde)
    for (hx, hy) in huecos or []:
        px, py = hx * ESC - x0, hy * ESC - y0
        v = lab[py, px]
        if v == 0:  # el punto cayó en una línea: buscar el blanco más cercano
            ys, xs = np.nonzero(lab[max(0, py - 12):py + 12, max(0, px - 12):px + 12])
            if len(ys):
                v = lab[max(0, py - 12) + ys[0], max(0, px - 12) + xs[0]]
        if v:
            ids.add(int(v))
    fondo = np.isin(lab, list(ids))
    figura = ~fondo
    # quedarse con la figura principal (y piezas grandes, p. ej. el balón)
    lab2, n2 = ndimage.label(figura)
    if n2 > 1:
        areas = ndimage.sum(figura, lab2, range(1, n2 + 1))
        keep = [i + 1 for i, ar in enumerate(areas) if ar >= minimo * areas.max()]
        figura = np.isin(lab2, keep)
    # ---- alfa del borde: franja de 6 px junto al fondo, por luminancia
    lum = rgb.astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
    cerca = figura & ndimage.binary_dilation(~figura, iterations=6)
    alpha = figura.astype(np.float32)
    a_borde = np.clip((250.0 - lum) / (250.0 - 70.0), 0, 1)
    alpha[cerca] = a_borde[cerca]
    # el interior de la franja que ya es contorno oscuro queda opaco; lo claro, transparente
    alpha = ndimage.maximum_filter(alpha * figura, size=1)
    # descontaminar: quitar el blanco mezclado en los píxeles semitransparentes
    a3 = np.clip(alpha, 1e-3, 1)[..., None]
    col = (rgb.astype(np.float32) - (1 - a3) * 255.0) / a3
    col = np.where(cerca[..., None], np.clip(col, 0, 255), rgb.astype(np.float32))
    rgba = np.dstack([col.round().astype(np.uint8), (alpha * 255).round().astype(np.uint8)])
    ys, xs = np.nonzero(alpha > 0.05)
    return rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def dibujar_huecos(n_hoja: int, caja: tuple, salida: str):
    x0, y0, x1, y1 = [v * ESC for v in caja]
    rgb = hoja(n_hoja)[y0:y1, x0:x1]
    lab, n, borde = componentes_blancas(rgb)
    im = Image.fromarray(rgb.copy()).convert("RGB")
    over = np.asarray(im).copy()
    areas = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
    d = ImageDraw.Draw(im)
    lista = []
    for i in range(1, n + 1):
        if i in borde or areas[i - 1] < 400:  # ignorar el fondo exterior y brillitos
            continue
        ys, xs = np.nonzero(lab == i)
        cy, cx = int(ys.mean()), int(xs.mean())
        lista.append((i, int(areas[i - 1]), (cx + x0) // ESC, (cy + y0) // ESC))
    over = np.asarray(im).copy()
    for i, ar, hx, hy in lista:
        over[lab == i] = [255, 120, 0]
    im = Image.fromarray(over); d = ImageDraw.Draw(im)
    for i, ar, hx, hy in lista:
        d.text((hx * ESC - x0, hy * ESC - y0), f"{hx},{hy}", fill=(0, 0, 255))
    im.thumbnail((900, 1600)); im.save(salida)
    for row in lista:
        print(row)


if __name__ == "__main__":
    if sys.argv[1] == "huecos":
        dibujar_huecos(int(sys.argv[2]), tuple(int(v) for v in sys.argv[3].split(",")), sys.argv[4])
