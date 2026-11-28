"""Extrae las vistas frontales (base de los muñecos articulados) con el recorte limpio v2."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from recorte2 import recortar

OUT = Path(__file__).resolve().parent.parent / "public/arte/rig"
FRENTES = {
  #        hoja  caja 1x                 huecos (fondo encerrado)  suelo (sombra del piso)
  "conejo": (2, (345, 160, 466, 458), [(402, 418)], 450),
  "chiva": (4, (305, 95, 437, 381), [(371, 337)], 373),
  "aguila": (3, (462, 60, 641, 333), [(552, 288)], 326),
  "diez": (2, (1032, 168, 1164, 464), [(1100, 411)], 455),
}
if __name__ == "__main__":
    for k, (h, caja, huecos, suelo) in FRENTES.items():
        rgba = recortar(h, caja, huecos=huecos, suelo=suelo)
        (OUT / k).mkdir(parents=True, exist_ok=True)
        Image.fromarray(rgba, "RGBA").save(OUT / k / "frente.png")
        # rejilla para marcar las piezas
        im = Image.fromarray(rgba, "RGBA"); bg = Image.new("RGBA", im.size, (20, 30, 80, 255)); bg.alpha_composite(im)
        d = ImageDraw.Draw(bg)
        for x in range(0, im.width, 50): d.line([(x, 0), (x, im.height)], fill=(255, 80, 80, 140 if x % 100 else 255), width=1)
        for y in range(0, im.height, 50): d.line([(0, y), (im.width, y)], fill=(80, 200, 255, 140 if y % 100 else 255), width=1)
        for x in range(0, im.width, 100): d.text((x + 2, 2), str(x), fill=(255, 255, 0, 255))
        for y in range(0, im.height, 100): d.text((2, y + 2), str(y), fill=(255, 255, 0, 255))
        bg.convert("RGB").save(f"/tmp/claude-0/-home-user-videos/73581387-00cc-50d2-90d9-9f59bc4a79ab/rej_{k}.png")
        print(k, im.size)
