#!/usr/bin/env python3
"""Doblaje automático: da una voz distinta a cada personaje de un guion.

Uso:
    python voces/doblaje.py GUION.txt --reparto REPARTO.json --salida CARPETA [--fps 30]

GUION.txt (una línea por intervención):
    # comentario
    NARRADOR: Era la final del siglo.
    PORTERO (gritando): ¡Ese balón era mío!
    [pausa 0.8]
    ÁRBITRO: Tarjeta amarilla.

    - Lo que va entre paréntesis tras el nombre es una acotación: se guarda en
      timeline.json pero no se lee en voz alta.
    - [pausa N] añade N segundos de silencio.

REPARTO.json:
    {
      "NARRADOR": {"voz": "es_ES-davefx-medium", "tono": -2, "velocidad": 0.95},
      "PORTERO":  {"voz": "es_MX-ald-medium", "tono": 3, "velocidad": 1.1, "efecto": "estadio"},
      "ÁRBITRO":  {"voz": "es_ES-sharvard-medium", "hablante": 1, "efecto": "silbato"}
    }

    voz        modelo de voces/modelos/ (sin .onnx)
    hablante   número de hablante en modelos con varios (sharvard: 0 o 1)
    tono       semitonos (+ agudo, - grave); de -7 a +7 suena natural/caricatura
    velocidad  1.0 normal, 1.2 rápido, 0.85 lento
    expresion  0-1, variación de entonación (0.667 por defecto; más = más vivo)
    efecto     ninguno | radio | telefono | estadio | eco | gigante | robot
    volumen    ganancia en dB

    Personajes que no estén en el reparto reciben una voz automática distinta
    (y se escriben en reparto_usado.json para reutilizarla en el siguiente video).

Salida (CARPETA):
    lineas/NNN_PERSONAJE.wav   cada intervención por separado
    dialogo.wav                todo seguido, 48 kHz, normalizado a -16 LUFS
    timeline.json              inicio/fin de cada frase (s y frames) + boca por frame
    reparto_usado.json         el reparto final con las voces automáticas
"""
import argparse, hashlib, json, os, re, subprocess, sys, tempfile, unicodedata, wave
from pathlib import Path

import numpy as np
from piper import PiperVoice, SynthesisConfig

AQUI = Path(__file__).resolve().parent
MODELOS = AQUI / "modelos"
SR = 48000

# Voces automáticas: combinaciones bien distintas entre sí.
POOL = [
    {"voz": "es_ES-davefx-medium", "tono": 0},
    {"voz": "es_MX-claude-high", "tono": 0},
    {"voz": "es_ES-sharvard-medium", "hablante": 0, "tono": 0},
    {"voz": "es_AR-daniela-high", "tono": 0},
    {"voz": "es_MX-ald-medium", "tono": 0},
    {"voz": "es_ES-sharvard-medium", "hablante": 1, "tono": 0},
    {"voz": "es_ES-davefx-medium", "tono": -4, "velocidad": 0.92},
    {"voz": "es_MX-claude-high", "tono": 4, "velocidad": 1.1},
    {"voz": "es_MX-ald-medium", "tono": -3},
    {"voz": "es_AR-daniela-high", "tono": 3, "velocidad": 1.08},
    {"voz": "es_ES-carlfm-x_low", "tono": -2},
    {"voz": "es_ES-sharvard-medium", "hablante": 0, "tono": 5, "velocidad": 1.15},
]

EFECTOS = {
    "ninguno": "",
    "radio": "highpass=f=300,lowpass=f=3400,acompressor=threshold=-20dB:ratio=6,volume=2dB",
    "telefono": "highpass=f=500,lowpass=f=2800,acrusher=bits=10:mode=log:aa=1",
    "estadio": "aecho=0.8:0.7:90|180:0.35|0.2",
    "eco": "aecho=0.8:0.85:300|600:0.4|0.25",
    "gigante": "lowpass=f=5000,aecho=0.8:0.8:60:0.4",
    "robot": "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75",
}

LINEA = re.compile(r"^\s*([^:\[\]#][^:(]*?)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$")
PAUSA = re.compile(r"^\s*\[\s*pausa\s+([\d.]+)\s*\]\s*$", re.I)


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^A-Za-z0-9]+", "_", s).strip("_").upper() or "X"


def leer_guion(ruta):
    items = []
    for n, raw in enumerate(Path(ruta).read_text(encoding="utf-8").splitlines(), 1):
        t = raw.strip()
        if not t or t.startswith("#"):
            continue
        if m := PAUSA.match(t):
            items.append({"pausa": float(m.group(1))})
        elif m := LINEA.match(t):
            items.append({"personaje": m.group(1).strip().upper(),
                          "acotacion": (m.group(2) or "").strip(),
                          "texto": m.group(3).strip()})
        else:
            sys.exit(f"Línea {n} no entendida (usa 'PERSONAJE: texto' o '[pausa N]'): {raw}")
    return items


def _timbre(c):
    return (c["voz"], c.get("hablante"))


def _distancia(c, usados):
    """Cuánto se distingue una voz de las ya usadas: otro modelo vale más que otro tono."""
    if not usados:
        return 99
    d = []
    for u in usados:
        if _timbre(u) != _timbre(c):
            d.append(10 + min(4, abs(float(c.get("tono", 0)) - float(u.get("tono", 0)))))
        else:
            d.append(min(8, abs(float(c.get("tono", 0)) - float(u.get("tono", 0)))))
    return min(d)


def asignar(personajes, reparto):
    final = dict(reparto)
    usados = list(reparto.values())
    for p in personajes:
        if p in final:
            continue
        h = int(hashlib.md5(p.encode()).hexdigest(), 16)
        candidatos = list(POOL) + [{**b, "tono": b.get("tono", 0) + s} for b in POOL for s in (-3, 3, -5, 5)
                                      if abs(b.get("tono", 0) + s) <= 6]
        mejor = max(candidatos, key=lambda c: (_distancia(c, usados), -abs(c.get("tono", 0)),
                                               -((h + candidatos.index(c)) % 97)))
        final[p] = dict(mejor)
        usados.append(mejor)
        print(f"  voz automática para {p}: {final[p]}")
    return final


_cache = {}
_kokoro = None


def kokoro():
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro
        ruta = MODELOS / "kokoro"
        if not (ruta / "kokoro-v1.0.onnx").exists():
            sys.exit("Falta Kokoro: corre voces/instalar.sh")
        _kokoro = Kokoro(str(ruta / "kokoro-v1.0.onnx"), str(ruta / "voices-v1.0.bin"))
    return _kokoro


def estilo_kokoro(nombre):
    """'ef_dora' o mezcla 'em_alex*0.6+em_santa*0.4'."""
    k = kokoro()
    total, suma = None, 0.0
    for parte in nombre.split("+"):
        v, _, peso = parte.partition("*")
        w = float(peso or 1)
        e = k.get_voice_style(v.strip()) * w
        total = e if total is None else total + e
        suma += w
    return total / suma


def voz(nombre):
    if nombre not in _cache:
        ruta = MODELOS / f"{nombre}.onnx"
        if not ruta.exists():
            disp = ", ".join(sorted(f.stem for f in MODELOS.glob("*.onnx")))
            sys.exit(f"No existe la voz '{nombre}'. Disponibles: {disp}. (¿Corriste voces/instalar.sh?)")
        _cache[nombre] = PiperVoice.load(str(ruta))
    return _cache[nombre]


def sintetizar(texto, cfg, destino):
    with tempfile.TemporaryDirectory() as td:
        crudo = Path(td) / "crudo.wav"
        if cfg["voz"].startswith("kokoro:"):
            audio, sr = kokoro().create(texto, voice=estilo_kokoro(cfg["voz"][7:]),
                                        speed=float(cfg.get("velocidad", 1.0)), lang="es")
            with wave.open(str(crudo), "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
                w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
        else:
            sc = SynthesisConfig(
                speaker_id=cfg.get("hablante"),
                length_scale=1.0 / float(cfg.get("velocidad", 1.0)),
                noise_scale=float(cfg.get("expresion", 0.667)),
            )
            with wave.open(str(crudo), "wb") as w:
                voz(cfg["voz"]).synthesize_wav(texto, w, syn_config=sc)
        filtros = []
        tono = float(cfg.get("tono", 0))
        if abs(tono) > 0.01:
            # formantes preservados en cambios pequeños: suena a otra persona, no a ardilla
            formante = "preserved" if abs(tono) <= 4 and not cfg.get("caricatura") else "shifted"
            filtros.append(f"rubberband=pitch={2 ** (tono / 12):.5f}:formant={formante}:pitchq=quality")
        # pulido: quita graves sucios, da presencia y un poco de sala
        filtros.append("highpass=f=80,equalizer=f=3000:t=q:w=1.2:g=2.5,acompressor=threshold=-18dB:ratio=3:attack=5:release=80")
        ef = cfg.get("efecto", "ninguno")
        if ef not in EFECTOS:
            sys.exit(f"Efecto '{ef}' desconocido. Opciones: {', '.join(EFECTOS)}")
        if EFECTOS[ef]:
            filtros.append(EFECTOS[ef])
        if cfg.get("volumen"):
            filtros.append(f"volume={float(cfg['volumen'])}dB")
        filtros.append(f"aresample={SR}")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(crudo), "-af", ",".join(filtros),
                        "-ac", "1", "-c:a", "pcm_s16le", str(destino)], check=True)


def leer_wav(ruta):
    with wave.open(str(ruta)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768


def boca(audio, fps):
    """Apertura de boca 0-1 por frame (envolvente de volumen suavizada)."""
    paso = SR / fps
    n = int(np.ceil(len(audio) / paso))
    rms = np.array([np.sqrt(np.mean(audio[int(i * paso):int((i + 1) * paso)] ** 2) + 1e-12) for i in range(n)])
    db = 20 * np.log10(rms)
    techo = np.percentile(db, 95) if n else -20  # relativo a la propia frase
    v = np.clip((db - (techo - 30)) / 30, 0, 1) ** 1.5  # 30 dB bajo el techo = cerrada
    v = np.convolve(v, [0.25, 0.5, 0.25], mode="same")  # sin parpadeos de 1 frame
    return [round(float(x), 2) for x in v]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("guion")
    ap.add_argument("--reparto", help="REPARTO.json (opcional)")
    ap.add_argument("--salida", required=True)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--hueco", type=float, default=0.25, help="silencio entre frases (s)")
    a = ap.parse_args()

    items = leer_guion(a.guion)
    reparto = json.loads(Path(a.reparto).read_text(encoding="utf-8")) if a.reparto else {}
    reparto = {k.upper(): v for k, v in reparto.items()}
    personajes = list(dict.fromkeys(i["personaje"] for i in items if "personaje" in i))
    reparto = asignar(personajes, reparto)

    out = Path(a.salida)
    (out / "lineas").mkdir(parents=True, exist_ok=True)
    pistas, timeline, t = [], [], 0.0
    silencio = lambda s: np.zeros(int(round(s * SR)), dtype=np.float32)

    n = 0
    for it in items:
        if "pausa" in it:
            pistas.append(silencio(it["pausa"]))
            t += it["pausa"]
            continue
        n += 1
        archivo = out / "lineas" / f"{n:03d}_{slug(it['personaje'])}.wav"
        sintetizar(it["texto"], reparto[it["personaje"]], archivo)
        au = leer_wav(archivo)
        dur = len(au) / SR
        timeline.append({
            "n": n, "personaje": it["personaje"], "texto": it["texto"], "acotacion": it["acotacion"],
            "archivo": str(archivo.relative_to(out)),
            "inicio": round(t, 3), "fin": round(t + dur, 3),
            "inicioFrame": round(t * a.fps), "finFrame": round((t + dur) * a.fps),
            "boca": boca(au, a.fps),
        })
        print(f"  {n:03d} {it['personaje']:<12} {dur:5.2f}s  {it['texto'][:60]}")
        pistas += [au, silencio(a.hueco)]
        t += dur + a.hueco

    total = np.concatenate(pistas) if pistas else silencio(0.1)
    with tempfile.TemporaryDirectory() as td:
        bruto = Path(td) / "bruto.wav"
        with wave.open(str(bruto), "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(total, -1, 1) * 32767).astype(np.int16).tobytes())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(bruto), "-af",
                        "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "1", str(out / "dialogo.wav")],
                       check=True)

    (out / "timeline.json").write_text(json.dumps(
        {"fps": a.fps, "duracion": round(t, 3), "duracionFrames": round(t * a.fps), "lineas": timeline},
        ensure_ascii=False, indent=1), encoding="utf-8")
    (out / "reparto_usado.json").write_text(json.dumps(reparto, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Listo: {out/'dialogo.wav'} ({t:.1f} s, {n} frases, {len(personajes)} personajes)")


if __name__ == "__main__":
    main()
