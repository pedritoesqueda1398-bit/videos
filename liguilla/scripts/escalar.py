"""Escala x4 una imagen con Real-ESRGAN anime 6B (ONNX, CPU), por mosaicos con solape.
Uso: python scripts/escalar.py entrada.jpg salida.png [--recorte x0,y0,x1,y1]"""
import argparse, time
from pathlib import Path
import numpy as np
import onnxruntime as ort
from PIL import Image

MODELO = Path(__file__).resolve().parent.parent / "modelos/realesrgan_anime6b.onnx"


def escalar(img: np.ndarray, tile: int = 192, pad: int = 16) -> np.ndarray:
    so = ort.SessionOptions()
    so.intra_op_num_threads = 4
    ses = ort.InferenceSession(str(MODELO), so, providers=["CPUExecutionProvider"])
    h, w, _ = img.shape
    x = img.astype(np.float32) / 255.0
    out = np.zeros((h * 4, w * 4, 3), np.float32)
    for y0 in range(0, h, tile):
        for x0 in range(0, w, tile):
            y1, x1 = min(h, y0 + tile), min(w, x0 + tile)
            py0, px0, py1, px1 = max(0, y0 - pad), max(0, x0 - pad), min(h, y1 + pad), min(w, x1 + pad)
            t = x[py0:py1, px0:px1].transpose(2, 0, 1)[None]
            r = ses.run(None, {"input": t})[0][0].transpose(1, 2, 0)
            oy, ox = (y0 - py0) * 4, (x0 - px0) * 4
            out[y0 * 4:y1 * 4, x0 * 4:x1 * 4] = r[oy:oy + (y1 - y0) * 4, ox:ox + (x1 - x0) * 4]
    return (np.clip(out, 0, 1) * 255).round().astype(np.uint8)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("entrada"); ap.add_argument("salida"); ap.add_argument("--recorte")
    a = ap.parse_args()
    im = Image.open(a.entrada).convert("RGB")
    if a.recorte:
        im = im.crop(tuple(int(v) for v in a.recorte.split(",")))
    t = time.time()
    res = escalar(np.asarray(im))
    Image.fromarray(res).save(a.salida)
    print(f"{im.size} -> {res.shape[1]}x{res.shape[0]} en {time.time() - t:.1f}s")
