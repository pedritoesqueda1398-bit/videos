import timeline from "./timeline.json";
import type { Especie, Gesto } from "../personajes/Personaje";

export const FPS = timeline.fps;
export const INTRO = 75; // frames de cortinilla antes de la primera frase
export const OUTRO = 105;
export const DURACION = INTRO + timeline.duracionFrames + OUTRO;

export type Linea = (typeof timeline.lineas)[number];
export const LINEAS: Linea[] = timeline.lineas;

export const ESPECIE: Record<string, Especie> = {
  PRESENTADORA: "presentadora",
  DIABLO: "diablo",
  ZORRO: "zorro",
  RAYADO: "rayado",
  ÁGUILA: "aguila",
  TUZA: "tuza",
  CHIVA: "chiva",
  LEÓN: "leon",
  MÁQUINA: "maquina",
};

export const NOMBRE: Record<string, string> = {
  PRESENTADORA: "Lupita Noticias",
  DIABLO: "El Diablo (Toluca)",
  ZORRO: "El Zorro (Atlas)",
  RAYADO: "El Rayado (Monterrey)",
  ÁGUILA: "La Águila (América)",
  TUZA: "La Tuza (Pachuca)",
  CHIVA: "La Chiva (Guadalajara)",
  LEÓN: "El León (León)",
  MÁQUINA: "La Máquina (Cruz Azul)",
};

export const COLOR: Record<string, string> = {
  PRESENTADORA: "#ffd21f",
  DIABLO: "#ff4a3d",
  ZORRO: "#ff8a2c",
  RAYADO: "#5aa0ff",
  ÁGUILA: "#ffd21f",
  TUZA: "#7fb2ff",
  CHIVA: "#ff4d63",
  LEÓN: "#3ddc7a",
  MÁQUINA: "#5ef2ff",
};

const GESTOS: Record<string, Gesto> = {
  sonriente: "feliz",
  presumido: "presumido",
  desesperado: "triste",
  orgulloso: "presumido",
  confundida: "confundido",
  dramática: "enojado",
  feliz: "feliz",
  llorando: "triste",
  robot: "normal",
};

/** Frame global → frame dentro del diálogo */
export const enDialogo = (f: number) => f - INTRO;

export const lineaEn = (f: number): Linea | undefined => {
  const d = enDialogo(f);
  return LINEAS.find((l) => d >= l.inicioFrame && d < l.finFrame);
};

export const ultimaLinea = (f: number): Linea | undefined => {
  const d = enDialogo(f);
  let u: Linea | undefined;
  for (const l of LINEAS) if (l.inicioFrame <= d) u = l;
  return u;
};

export const bocaDe = (personaje: string, f: number) => {
  const l = lineaEn(f);
  if (!l || l.personaje !== personaje) return 0;
  return l.boca[enDialogo(f) - l.inicioFrame] ?? 0;
};

export const gestoDe = (personaje: string, f: number): Gesto => {
  const l = ultimaLinea(f);
  if (!l || l.personaje !== personaje) return "normal";
  return GESTOS[l.acotacion] ?? "normal";
};

/** Parpadeo pseudoaleatorio estable por personaje */
export const parpadea = (personaje: string, f: number) => {
  let h = 0;
  for (const c of personaje) h = (h * 31 + c.charCodeAt(0)) % 1000;
  const periodo = 70 + (h % 40);
  return (f + h) % periodo < 4;
};

export const inicioDe = (n: number) => INTRO + LINEAS[n - 1].inicioFrame;
export const finDe = (n: number) => INTRO + LINEAS[n - 1].finFrame;

// Escenas: qué frases van en cada una
export type EscenaId = "estudio" | "toluca" | "mty" | "pachuca" | "leon";
const ESCENA_DE: Record<number, EscenaId> = {
  1: "estudio", 2: "estudio", 3: "toluca", 4: "toluca", 5: "estudio", 6: "toluca", 7: "estudio",
  8: "mty", 9: "mty", 10: "estudio", 11: "pachuca", 12: "pachuca", 13: "estudio", 14: "leon", 15: "leon", 16: "estudio",
};

export type Tramo = { escena: EscenaId; desde: number; hasta: number; lineas: number[] };
export const TRAMOS: Tramo[] = (() => {
  const out: Tramo[] = [];
  for (const l of LINEAS) {
    const e = ESCENA_DE[l.n];
    const ult = out[out.length - 1];
    if (ult && ult.escena === e) ult.lineas.push(l.n);
    else out.push({ escena: e, desde: l.n === 1 ? INTRO : inicioDe(l.n) - 6, hasta: 0, lineas: [l.n] });
  }
  out.forEach((t, i) => (t.hasta = i + 1 < out.length ? out[i + 1].desde : DURACION - OUTRO));
  return out;
})();
