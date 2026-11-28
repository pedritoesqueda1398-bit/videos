"""Convierte la vista frontal de cada personaje en un muñeco articulado de recortes (cut-out).

1. Las líneas negras del dibujo dividen la figura en zonas cerradas (pelaje, jersey, calcetas...).
   Cada zona va a la pieza (cabeza, brazos, piernas, torso) donde cae la mayor parte de su área.
2. Cada línea negra va a la pieza que está delante (prioridad: cabeza/brazos > torso > piernas).
3. El torso se rellena (inpainting) donde lo tapaban brazos y cabeza, para que no queden huecos al moverlos.
4. Brazos y piernas se prolongan por arriba (bajo manga y short) para que la articulación nunca se vea cortada.
5. Las mangas se copian a una capa encima de los brazos: tapan la unión del hombro.
Salida: public/arte/rig/<id>/<pieza>.png + rig.json (desplazamientos, pivotes, orden de capas).
"""
import json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

RAIZ = Path(__file__).resolve().parent.parent
RIG = RAIZ / "public/arte/rig"
PARTES = ["cabeza", "brazo_i", "brazo_d", "pierna_i", "pierna_d"]  # 0 = torso
SESGO = {0: 1.5, 1: 3.0, 2: 3.0, 3: 3.0, 4: 0.0, 5: 0.0}  # quién se queda las líneas (pieza de delante)

CFG = {
  "conejo": {
    "cabeza": [(0, 0), (461, 0), (461, 515), (0, 515)],
    "brazo_i": [(0, 655), (140, 655), (140, 870), (0, 870)],
    "brazo_d": [(330, 655), (461, 655), (461, 870), (335, 870)],
    "pierna_i": [(0, 900), (231, 900), (231, 1162), (0, 1162)],
    "pierna_d": [(231, 900), (461, 900), (461, 1162), (231, 1162)],
    "manga_i": [(55, 560), (160, 560), (160, 700), (55, 700)],
    "manga_d": [(300, 560), (410, 560), (410, 700), (300, 700)],
    "cuello": 515,
    # mandíbula: franja vertical bajo la línea de la boca (borde superior = labio de abajo)
    "boca": {"borde": [(194, 431), (212, 442), (230, 447), (283, 449), (296, 444), (310, 431)], "dientes": [(229, 440), (284, 440), (284, 485), (229, 485)], "dmax": 26},
    "ojos": [(205, 371, 36, 28), (292, 376, 22, 25)], "parpado": (215, 412),
    "codo": {"i": 738, "d": 738},
  },
  "chiva": {
    "cabeza": [(0, 0), (489, 0), (489, 350), (325, 362), (300, 440), (190, 440), (165, 362), (0, 350)],
    "brazo_i": [(0, 535), (126, 535), (132, 800), (0, 800)],
    "brazo_d": [(360, 535), (489, 535), (489, 800), (356, 800)],
    "pierna_i": [(0, 818), (244, 812), (244, 1107), (0, 1107)],
    "pierna_d": [(244, 812), (489, 822), (489, 1107), (244, 1107)],
    "manga_i": [(15, 400), (140, 400), (140, 545), (15, 545)],
    "manga_d": [(350, 400), (475, 400), (475, 545), (350, 545)],
    "cuello": 360,
    "boca": {"borde": [(206, 316), (245, 318), (284, 316)], "dientes": None, "dmax": 22},
    "ojos": [(202, 196, 27, 26), (293, 197, 26, 26)], "parpado": (250, 230),
    "codo": {"i": 600, "d": 600},
  },
  "aguila": {
    "cabeza": [(0, 0), (662, 0), (662, 255), (430, 262), (400, 300), (265, 300), (232, 262), (0, 255)],
    "brazo_i": [(0, 440), (190, 455), (205, 600), (196, 700), (182, 810), (0, 810)],
    "brazo_d": [(470, 455), (662, 440), (662, 810), (480, 810), (466, 700), (457, 600)],
    "pierna_i": [(190, 722), (331, 722), (331, 1049), (40, 1049), (40, 880), (190, 850)],
    "pierna_d": [(331, 722), (472, 722), (472, 850), (625, 880), (625, 1049), (331, 1049)],
    "manga_i": [(50, 270), (210, 270), (210, 470), (50, 470)],
    "manga_d": [(452, 270), (612, 270), (612, 470), (452, 470)],
    "cuello": 262,
    "boca": {"borde": [(286, 214), (310, 222), (332, 226), (354, 222), (378, 214)], "dientes": None, "dmax": 20},
    "ojos": [(262, 90, 18, 28), (393, 93, 22, 27)], "parpado": (330, 55),
    "codo": None,  # alas: una sola pieza que aletea desde el hombro
  },
  "diez": {
    "cabeza": [(0, 0), (501, 0), (501, 298), (0, 298)],
    "brazo_i": [(0, 455), (145, 460), (148, 600), (142, 740), (0, 740)],
    "brazo_d": [(355, 460), (501, 455), (501, 740), (358, 740), (352, 600)],
    "pierna_i": [(0, 772), (250, 772), (250, 1160), (0, 1160)],
    "pierna_d": [(250, 772), (501, 772), (501, 1160), (250, 1160)],
    "manga_i": [(90, 330), (165, 330), (165, 475), (90, 475)],
    "manga_d": [(340, 330), (420, 330), (420, 475), (340, 475)],
    "cuello": 298,
    "boca": {"borde": [(241, 237), (255, 245), (276, 250), (300, 255), (309, 248)], "dientes": None, "dmax": 15},
    "ojos": [(254, 181, 22, 21), (322, 192, 16, 20)], "parpado": (290, 215),
    "codo": {"i": 535, "d": 535},
  },
}


def poli(shape, pts):
    m = Image.new("L", (shape[1], shape[0]), 0)
    ImageDraw.Draw(m).polygon(pts, fill=1)
    return np.array(m, bool)


def segmentar(rgba: np.ndarray, cfg: dict) -> np.ndarray:
    a = rgba[..., 3] > 127
    lum = rgba[..., :3].astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
    oscuro = (lum < 95) & a
    pix = np.zeros(a.shape, np.int8)
    for i, p in enumerate(PARTES, 1):
        pix[poli(a.shape, cfg[p])] = i
    etiqueta = np.full(a.shape, -1, np.int8)
    regs, n = ndimage.label(a & ~oscuro)
    for r, sl in enumerate(ndimage.find_objects(regs), 1):
        if sl is None:
            continue
        m = regs[sl] == r
        vals = pix[sl][m]
        cuenta = np.bincount(vals, minlength=6)
        mejor = int(cuenta.argmax())
        vista = etiqueta[sl]
        if cuenta[mejor] >= 0.8 * m.sum():
            vista[m] = mejor
        else:  # zona que cruza dos piezas: se parte por los polígonos
            vista[m] = vals
    # límites duros: una pieza sólo puede tener píxeles dentro de su polígono (lo que se cuela vuelve al torso)
    limites = {i: poli(a.shape, cfg[p]) for i, p in enumerate(PARTES, 1)}
    for i, m in limites.items():
        etiqueta[(etiqueta == i) & ~m] = 0
    # líneas: a la pieza más cercana, con ventaja para la que está delante
    lineas = oscuro & (etiqueta < 0)
    mejor_d = np.full(a.shape, np.inf, np.float32)
    for i in range(6):
        mi = etiqueta == i
        if not mi.any():
            continue
        d = ndimage.distance_transform_edt(~mi).astype(np.float32) - SESGO[i]
        gana = lineas & (d < mejor_d)
        etiqueta[gana] = i
        mejor_d[gana] = d[gana]
    for i, m in limites.items():
        etiqueta[(etiqueta == i) & ~m] = 0
    etiqueta[~a] = -1
    return etiqueta


def capa(rgba, mask):
    out = rgba.copy()
    out[..., 3] = np.where(mask, rgba[..., 3], 0)
    return out


def prolongar_arriba(img: np.ndarray, mask: np.ndarray, px: int) -> tuple:
    """Alarga la pieza hacia arriba copiando su fila superior (queda escondida bajo manga/short)."""
    out = img.copy()
    m = mask.copy()
    cols = np.nonzero(mask.any(axis=0))[0]
    tope_global = np.nonzero(mask.any(axis=1))[0].min()
    for x in cols:
        ys = np.nonzero(mask[:, x])[0]
        top = ys.min()
        if top > tope_global + 25:  # columnas del borde curvo: no son la articulación
            continue
        src = min(top + 4, ys.max())
        y0 = max(0, top - px)
        out[y0:top, x] = img[src, x]
        m[y0:top, x] = True
    return out, m


def limpiar_suelo(img: np.ndarray, alto: int = 70) -> np.ndarray:
    """Quita la sombra gris del piso pegada bajo los zapatos: en las últimas filas, todo lo que
    queda por debajo del último contorno oscuro de cada columna es suelo."""
    out = img.copy()
    a = out[..., 3] > 0
    if not a.any():
        return out
    ys = np.nonzero(a.any(axis=1))[0]
    y_fin = ys.max()
    y_ini = max(0, y_fin - alto)
    lum = out[..., :3].astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
    oscuro = (lum < 95) & a
    for x in np.nonzero(a[y_ini:].any(axis=0))[0]:
        col = np.nonzero(oscuro[y_ini:, x])[0]
        if len(col) == 0:
            out[y_ini:, x, 3] = 0
        else:
            out[y_ini + col.max() + 3:, x, 3] = 0
    return out


def sin_restos(img: np.ndarray, minimo: float = 0.03) -> np.ndarray:
    """Quita fragmentos sueltos (restos de líneas o plumas de otra pieza)."""
    a = img[..., 3] > 40
    lab, n = ndimage.label(a, structure=np.ones((3, 3)))
    if n <= 1:
        return img
    areas = ndimage.sum(a, lab, range(1, n + 1))
    quitar = np.isin(lab, [i + 1 for i, ar in enumerate(areas) if ar < minimo * areas.max()])
    quitar = ndimage.binary_dilation(quitar, iterations=2) & ~np.isin(lab, [i + 1 for i, ar in enumerate(areas) if ar >= minimo * areas.max()])
    out = img.copy()
    out[quitar, 3] = 0
    return out


def recortar_bbox(img):
    ys, xs = np.nonzero(img[..., 3] > 8)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return img[y0:y1, x0:x1], int(x0), int(y0)


def construir(k: str):
    cfg = CFG[k]
    rgba = np.array(Image.open(RIG / k / "frente.png").convert("RGBA"))
    H, W = rgba.shape[:2]
    et = segmentar(rgba, cfg)
    a = rgba[..., 3] > 0
    datos = {"w": W, "h": H, "piezas": {}}
    TINTA = np.array([24, 17, 22], np.uint8)
    yy = np.arange(H)[:, None]
    # ---- torso con relleno donde lo tapaban brazos y cabeza (nunca las piernas: van detrás)
    torso = et == 0
    envolvente = ndimage.binary_closing(torso, structure=np.ones((3, 3)), iterations=20)
    cubre_brazos = envolvente & ((et == 2) | (et == 3))
    cuello = (et == 1) & (yy > cfg["cuello"] - 50)
    hueco = (cubre_brazos | cuello) & ~torso
    bgr = cv2.cvtColor(rgba[..., :3], cv2.COLOR_RGB2BGR)
    # todo lo que no es torso cuenta como desconocido: el relleno sólo toma colores del torso
    relleno = cv2.inpaint(bgr, ((~torso) * 255).astype(np.uint8), 9, cv2.INPAINT_TELEA)
    torso_img = rgba.copy()
    torso_img[..., :3] = np.where(hueco[..., None], cv2.cvtColor(relleno, cv2.COLOR_BGR2RGB), rgba[..., :3])
    torso_img[..., 3] = np.where(torso, rgba[..., 3], np.where(hueco, 255, 0))
    # contorno propio del torso: aparece cuando un brazo o la cabeza se apartan
    mt = torso_img[..., 3] > 127
    borde_t = mt & ~ndimage.binary_erosion(mt, iterations=5)
    torso_img[borde_t, :3] = TINTA
    piezas = {"torso": torso_img}
    for i, p in enumerate(PARTES, 1):
        m = et == i
        img = capa(rgba, m)
        if p.startswith("brazo"):
            img, _ = prolongar_arriba(img, m, 40)
        elif p.startswith("pierna"):
            img, _ = prolongar_arriba(limpiar_suelo(img), m, 60)
        piezas[p] = img
    # ---- mandíbula: franja vertical bajo el labio; deja un hueco que se ve oscuro al abrir
    b = cfg["boca"]
    borde = b["borde"]
    franja = poli((H, W), borde + [(borde[-1][0], H), (borde[0][0], H)])
    if b["dientes"]:
        franja &= ~poli((H, W), b["dientes"])
    cab = piezas["cabeza"]
    m_cab = cab[..., 3] > 0
    jaw = franja & m_cab
    piezas["mandibula"] = capa(cab, jaw)
    piezas["cabeza"] = capa(cab, m_cab & ~jaw)
    # interior de la boca (va detrás de la cabeza): rojo oscuro con lengua
    interior = np.zeros((H, W, 4), np.uint8)
    hueco_boca = ndimage.binary_dilation(jaw, iterations=2) & franja
    interior[hueco_boca] = [70, 12, 26, 255]
    cx = int(np.mean([p[0] for p in borde])); cy = int(np.mean([p[1] for p in borde]))
    ancho = (borde[-1][0] - borde[0][0]) * 0.32
    lengua = np.zeros((H, W), np.uint8)
    cv2.ellipse(lengua, (cx, int(cy + b["dmax"] * 0.95)), (int(ancho), int(b["dmax"] * 0.5)), 0, 0, 360, 1, -1)
    interior[(lengua > 0) & hueco_boca] = [214, 82, 98, 255]
    piezas["boca_interior"] = interior
    # ---- codos: brazo en dos piezas + articulación redonda del color del brazo
    codos = {}
    if cfg["codo"]:
        for lado, i in (("i", 2), ("d", 3)):
            ye = cfg["codo"][lado]
            img = piezas[f"brazo_{lado}"]
            m = img[..., 3] > 0
            fila = np.nonzero(m[ye - 14])[0]  # el brazo justo encima del codo (no el guante/puño)
            x0e, x1e = fila.min(), fila.max()
            ex = float((x0e + x1e) / 2)
            radio = float((x1e - x0e) / 2 - 1)
            arriba = m & (yy < ye)
            abajo = m & (yy >= ye)
            piezas[f"brazo_{lado}"] = capa(img, arriba)
            piezas[f"antebrazo_{lado}"] = capa(img, abajo)
            muestra = img[max(0, ye - 40):ye - 6][..., :3][m[max(0, ye - 40):ye - 6]]
            lum_m = muestra.astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
            color = np.median(muestra[lum_m > 110], axis=0) if (lum_m > 110).any() else np.median(muestra, axis=0)
            codos[lado] = {"x": ex, "y": float(ye), "r": radio, "color": "#%02x%02x%02x" % tuple(int(c) for c in color)}
    datos["codos"] = codos
    # ---- ojos (para parpadear): elipses y color del párpado muestreado junto a la cara
    px_, py_ = cfg["parpado"]
    col = rgba[py_ - 3:py_ + 3, px_ - 3:px_ + 3, :3].reshape(-1, 3).mean(0)
    datos["ojos"] = [{"cx": cx_, "cy": cy_, "rx": rx_, "ry": ry_} for (cx_, cy_, rx_, ry_) in cfg["ojos"]]
    datos["parpado"] = "#%02x%02x%02x" % tuple(int(c) for c in col)
    datos["boca"] = {"dmax": b["dmax"]}
    for lado in ("i", "d"):
        mm = poli((H, W), cfg[f"manga_{lado}"]) & torso
        piezas[f"manga_{lado}"] = capa(rgba, mm)
    # ---- pivotes (en coordenadas del lienzo completo)
    def tope(i):
        m = et == i
        ys, xs = np.nonzero(m)
        top = ys.min()
        franja = xs[ys < top + 25]
        return float(franja.mean()), float(top)
    piv = {}
    for i, p in enumerate(PARTES, 1):
        if p == "cabeza":
            ys, xs = np.nonzero(et == 1)
            franja = xs[ys > ys.max() - 40]
            piv[p] = [float(franja.mean()), float(cfg["cuello"])]
        elif p.startswith("brazo"):
            # el hombro real está dentro de la manga, por encima del borde donde empieza el brazo
            x, y = tope(i)
            hacia_dentro = 10 if p.endswith("i") else -10
            piv[p] = [x + hacia_dentro, y - 22]
        else:
            x, y = tope(i)
            piv[p] = [x, y + 8]
    for lado, c in codos.items():
        piv[f"codo_{lado}"] = [c["x"], c["y"]]
    for nombre, img in piezas.items():
        if nombre not in ("boca_interior",):
            img = sin_restos(img)
        rec, x0, y0 = recortar_bbox(img)
        Image.fromarray(rec, "RGBA").save(RIG / k / f"{nombre}.png")
        datos["piezas"][nombre] = {"x": x0, "y": y0, "w": int(rec.shape[1]), "h": int(rec.shape[0])}
    datos["pivotes"] = piv
    # vista de control: cada pieza de un color
    colores = np.array([[230, 230, 230], [255, 80, 80], [80, 200, 80], [80, 120, 255], [255, 200, 0], [200, 80, 255]], np.uint8)
    vis = np.zeros((H, W, 3), np.uint8) + 20
    for i in range(6):
        vis[et == i] = (colores[i] * 0.6 + rgba[et == i, :3] * 0.4).astype(np.uint8)
    for p, (x, y) in piv.items():
        cv2.circle(vis, (int(x), int(y)), 7, (255, 255, 255), -1)
    Image.fromarray(vis).save(f"/tmp/claude-0/-home-user-videos/73581387-00cc-50d2-90d9-9f59bc4a79ab/seg_{k}.png")
    return datos


if __name__ == "__main__":
    todo = {}
    for k in CFG:
        todo[k] = construir(k)
        print(k, {p: [round(v) for v in xy] for p, xy in todo[k]["pivotes"].items()})
    json.dump(todo, open(RIG / "rig.json", "w"), indent=1)
