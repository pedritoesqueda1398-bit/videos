"""Genera cuerpo.png (personaje sin cabeza) y datos de anclaje de cabezas para el muñeco de recortes."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
B = Path(__file__).resolve().parent.parent / "public/arte/personajes"
# polígono de la cabeza en el héroe (px de heroe.png); se borra para pegar encima la expresión
CABEZA = {
  "conejo": [(20, 0), (300, 0), (300, 200), (232, 214), (224, 296), (200, 336), (120, 342), (40, 300), (18, 240)],
  "aguila": [(128, 0), (430, 0), (430, 118), (352, 150), (300, 146), (262, 178), (182, 172), (136, 140)],
  "chiva": [(0, 0), (262, 0), (262, 170), (246, 218), (200, 228), (160, 202), (90, 142), (0, 142)],
  "diez_chivas": [(70, 0), (280, 0), (280, 150), (242, 186), (200, 202), (150, 196), (118, 160), (118, 120), (70, 110)],
  "diez_azul": [(28, 0), (245, 0), (245, 150), (202, 202), (140, 208), (80, 182), (36, 120)],
}
datos = {}
for k, poli in CABEZA.items():
    im = Image.open(B / k / "heroe.png").convert("RGBA")
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).polygon(poli, fill=255)
    a = np.array(im); a[np.array(m) > 0, 3] = 0
    Image.fromarray(a).save(B / k / "cuerpo.png")
    xs = [p[0] for p in poli]; ys = [p[1] for p in poli]
    # caja de la cabeza original (para escalar y centrar la expresión)
    al = np.array(im)[:, :, 3] > 30
    sub = al & (np.array(m) > 0)
    yy, xx = np.where(sub)
    datos[k] = {"w": im.width, "h": im.height, "cabeza": [int(xx.min()), int(yy.min()), int(xx.max()), int(yy.max())], "exprs": {}}
    for e in sorted((B / k).glob("expr*.png")):
        ea = np.array(Image.open(e))[:, :, 3] > 30
        h = ea.shape[0]
        top = ea[: int(h * 0.82)]  # sin el cuello de la camiseta
        yy, xx = np.where(top)
        datos[k]["exprs"][e.stem] = {"w": ea.shape[1], "h": h, "cabeza": [int(xx.min()), int(yy.min()), int(xx.max()), int(yy.max())]}
json.dump(datos, open(B / "munecos.json", "w"), indent=1)
print(json.dumps({k: v["cabeza"] for k, v in datos.items()}))
