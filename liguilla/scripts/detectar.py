"""Detecta cada dibujo en una hoja de modelo (fondo blanco) y dibuja sus cajas numeradas."""
import sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
ruta, salida = sys.argv[1], sys.argv[2]
im = Image.open(ruta).convert("RGB"); a = np.asarray(im).astype(int)
tinta = (a.min(axis=2) < 225)  # todo lo que no es blanco
tinta = ndimage.binary_dilation(tinta, iterations=4)
lab, n = ndimage.label(tinta)
cajas = []
for i, sl in enumerate(ndimage.find_objects(lab)):
    y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    if (x1 - x0) * (y1 - y0) < 2500: continue
    cajas.append([x0, y0, x1, y1])
cajas.sort(key=lambda c: (c[1] // 80, c[0]))
d = ImageDraw.Draw(im)
for k, c in enumerate(cajas):
    d.rectangle(c, outline=(255, 0, 0), width=2)
    d.text((c[0] + 3, c[1] + 3), str(k), fill=(255, 0, 0))
im.save(salida)
json.dump(cajas, open(salida + ".json", "w"))
print(len(cajas))
