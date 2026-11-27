"""Genera música y efectos originales (sintetizados) para el corto. Uso: python scripts/sonido.py"""
import wave, numpy as np
from pathlib import Path
SR = 48000
OUT = Path(__file__).resolve().parent.parent / "public" / "audio"
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)

def t(s): return np.arange(int(s * SR)) / SR
def nota(n): return 440 * 2 ** ((n - 69) / 12)
def env(x, a=0.005, r=0.1):
    n = len(x); e = np.ones(n); A = min(n, max(1, int(a*SR))); R = min(n, max(1, int(r*SR)))
    e[:A] = np.linspace(0, 1, A); e[-R:] *= np.linspace(1, 0, R); return x * e
def saw(f, s): tt = t(s); return 2 * ((tt * f) % 1) - 1
def sq(f, s): return np.sign(np.sin(2*np.pi*f*t(s)))
def sine(f, s): return np.sin(2*np.pi*f*t(s))
def lp(x, k=8):
    return np.convolve(x, np.ones(k)/k, mode="same")
def guardar(nombre, x, vol=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * vol
    st = np.stack([x, x], 1)
    with wave.open(str(OUT / nombre), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())
def mezclar(largo, *partes):
    y = np.zeros(int(largo*SR))
    for ini, x in partes:
        i = int(ini*SR); y[i:i+len(x)] += x[:len(y)-i]
    return y

# Fanfarria de noticiero: metales sintéticos + timbal
def metal(n, s):
    f = nota(n); x = saw(f, s) + 0.5*saw(f*1.005, s) + 0.3*sq(f/2, s)
    return env(lp(x, 6), 0.02, 0.15)
acordes = [(0.0, [60,64,67], .28), (0.3, [60,64,67], .14), (0.45, [65,69,72], .3), (0.8, [67,71,74], .3), (1.15, [72,76,79,84], 1.2)]
partes = []
for ini, ns, d in acordes:
    partes.append((ini, sum(metal(n, d) for n in ns)))
timbal = env(sine(70, .6) * np.exp(-t(.6)*7), .002, .1)
partes += [(0, timbal), (1.15, timbal*1.3)]
guardar("jingle.wav", mezclar(2.6, *partes))

# Cama musical alegre 120 bpm, 16 compases, se repite
beat = .5; largo = 16*4*beat
bajo = [36, 36, 41, 43]; acc = [[60,64,67],[60,64,67],[65,69,72],[67,71,74]]
partes = []
for c in range(16):
    k = c % 4
    for b in range(4):
        ini = (c*4+b)*beat
        partes.append((ini, 0.5*env(sq(nota(bajo[k]), .22), .003, .08)))
        partes.append((ini+beat/2, 0.18*sum(env(sine(nota(n), .15)*np.exp(-t(.15)*18), .002, .05) for n in acc[k])))
        partes.append((ini, 0.25*env(rng.standard_normal(int(.04*SR))*np.exp(-np.arange(int(.04*SR))/400), .001, .01)))
    if c % 2 == 1:
        mel = [72, 74, 76, 79] if k < 2 else [77, 76, 74, 71]
        for i, n in enumerate(mel):
            partes.append(((c*4+i)*beat, 0.12*env(sq(nota(n), .2), .005, .1)))
guardar("cama.wav", mezclar(largo, *partes), .6)

# Grada: ruido rosa filtrado con oleadas
n = int(12*SR); w = rng.standard_normal(n)
rosa = np.cumsum(w); rosa -= np.convolve(rosa, np.ones(400)/400, mode="same")
mod = 0.6 + 0.4*np.sin(2*np.pi*t(12)*0.25) + 0.2*np.sin(2*np.pi*t(12)*0.9)
x = rosa*mod; x[:SR//2] *= np.linspace(0,1,SR//2); x[-SR//2:] *= np.linspace(1,0,SR//2)
guardar("grada.wav", x, .5)

# Silbato (trino)
s = .9; x = sine(2900, s) * (0.6 + 0.4*np.sign(np.sin(2*np.pi*28*t(s)))) + 0.2*sine(5800, s)
guardar("silbato.wav", env(x, .01, .08), .5)

# Error de robot
x = np.concatenate([env(sq(110, .22)+0.5*sq(165, .22), .002, .03), np.zeros(int(.08*SR))]*3)
guardar("error.wav", lp(x, 4), .5)

# Golpe (tarjeta que cae)
s = .5; x = sine(60, s)*np.exp(-t(s)*9) + 0.4*rng.standard_normal(int(s*SR))*np.exp(-t(s)*30)
guardar("golpe.wav", x, .8)

# Whoosh de transición
s = .35; x = rng.standard_normal(int(s*SR)); x = lp(x, 3) - lp(x, 40)
x *= np.sin(np.pi*t(s)/s)**2
guardar("whoosh.wav", x, .45)

# Platillos de risa / remate (ba-dum-tss)
tom = lambda f: env(sine(f, .25)*np.exp(-t(.25)*14), .002, .05)
tss = rng.standard_normal(int(.7*SR)); tss = (tss - lp(tss, 6))*np.exp(-t(.7)*5)
guardar("badumtss.wav", mezclar(1.2, (0, tom(180)), (.16, tom(130)), (.34, tss*.8)), .7)
print("ok", sorted(p.name for p in OUT.glob("*.wav")))
