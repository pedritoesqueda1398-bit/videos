"""Recorta personajes de las hojas de modelo y les quita el fondo blanco (relleno desde los bordes).
Uso: python scripts/recortar.py  -> public/arte/personajes/<id>/<pieza>.png"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

RAIZ = Path(__file__).resolve().parent.parent
HOJAS = RAIZ / "public/arte/hojas"
OUT = RAIZ / "public/arte/personajes"

# pieza: (hoja, caja x0,y0,x1,y1, [zonas a borrar en coords de hoja])
PIEZAS = {
  "conejo/heroe": (2, (0, 0, 352, 836), [(292, 0, 352, 126), (270, 735, 352, 836), (262, 528, 352, 676)]),
  "conejo/festeja": (2, (503, 742, 638, 952), []),
  **{f"conejo/expr{i}": (2, b, []) for i, b in enumerate([(255, 535, 352, 672), (355, 535, 452, 672), (452, 535, 552, 672), (552, 535, 652, 672), (652, 535, 758, 672)])},
  "diez_azul/heroe": (2, (770, 0, 1029, 842), []),
  "logos/el_diez": (2, (1062, 2, 1490, 174), []),
  **{f"diez_azul/expr{i}": (2, b, []) for i, b in enumerate([(1000, 538, 1128, 684), (1128, 538, 1255, 684), (1253, 538, 1376, 684), (1374, 538, 1499, 684)])},
  "aguila/heroe": (3, (8, 118, 506, 766), [(0, 118, 176, 264), (452, 118, 506, 336)]),
  "aguila/festeja": (3, (532, 778, 752, 996), []),
  **{f"aguila/expr{i}": (3, b, []) for i, b in enumerate([(1054, 58, 1200, 190), (1200, 58, 1345, 190), (1345, 58, 1497, 190), (1054, 188, 1200, 322), (1200, 188, 1345, 322), (1345, 188, 1497, 322)])},
  "diez_negro/heroe": (3, (758, 322, 1242, 996), [(758, 322, 845, 645), (1126, 780, 1242, 996)]),
  **{f"diez_negro/expr{i}": (3, b, []) for i, b in enumerate([(1129, 784, 1252, 936), (1254, 784, 1377, 936), (1377, 784, 1500, 936)])},
  "chiva/heroe": (4, (4, 318, 388, 998), [(362, 660, 388, 998), (303, 468, 388, 624)]),
  "chiva/festeja": (4, (798, 678, 1047, 952), []),
  **{f"chiva/expr{i}": (4, b, []) for i, b in enumerate([(300, 474, 422, 622), (420, 464, 567, 622), (569, 464, 699, 622), (706, 469, 829, 622), (829, 469, 959, 622), (959, 469, 1101, 622)])},
  "diez_chivas/heroe": (4, (1058, 178, 1433, 972), [(1366, 150, 1433, 972)]),
  **{f"diez_chivas/expr{i}": (4, b, []) for i, b in enumerate([(1353, 148, 1487, 302), (1360, 304, 1494, 460), (1366, 460, 1500, 614), (1363, 618, 1499, 780)])},
}

def sin_fondo(rgb: np.ndarray) -> np.ndarray:
    a = rgb.astype(int)
    blanco = (a.min(axis=2) > 222) & ((a.max(axis=2) - a.min(axis=2)) < 34)
    # cerrar huecos del contorno: el relleno no puede colarse por líneas de 1-2 px abiertas
    linea = ndimage.binary_dilation(a.max(axis=2) < 150, iterations=2)
    blanco &= ~linea
    # sólo el blanco conectado al borde es fondo (el blanco interior, como guantes, se queda)
    lab, _ = ndimage.label(blanco)
    borde = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fondo = np.isin(lab, list(borde))
    fondo = ndimage.binary_opening(fondo, iterations=1)
    figura = ~fondo
    # el contorno engordado se devuelve al fondo donde toca fondo (no queda halo)
    # quedarse sólo con la figura principal (quita etiquetas y restos de la hoja)
    lab2, n2 = ndimage.label(figura)
    if n2 > 1:
        areas = ndimage.sum(figura, lab2, range(1, n2 + 1))
        keep = [i + 1 for i, ar in enumerate(areas) if ar >= 0.08 * areas.max()]
        figura = np.isin(lab2, keep)
    alpha = figura.astype(np.uint8) * 255
    # borde suave de 1 px
    alpha = np.asarray(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(0.7)))
    return alpha

info = {}
for pieza, (hoja, (x0, y0, x1, y1), borrar) in PIEZAS.items():
    im = np.array(Image.open(HOJAS / f"{hoja}.jpg").convert("RGB"))
    for (bx0, by0, bx1, by1) in borrar:
        im[by0:by1, bx0:bx1] = 255
    rec = im[y0:y1, x0:x1].copy()
    if "/expr" in pieza:  # marcos de los paneles de expresiones
        m = 6
        rec[:m] = 255; rec[-m:] = 255; rec[:, :m] = 255; rec[:, -m:] = 255
    alpha = sin_fondo(rec)
    # recortar al contenido
    ys, xs = np.where(alpha > 20)
    cy0, cy1, cx0, cx1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgba = np.dstack([rec, alpha])[cy0:cy1, cx0:cx1]
    destino = OUT / f"{pieza}.png"
    destino.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, "RGBA").save(destino)
    info[pieza] = {"w": int(cx1 - cx0), "h": int(cy1 - cy0)}
json.dump(info, open(OUT / "medidas.json", "w"), indent=1)
print(len(info), "piezas")
