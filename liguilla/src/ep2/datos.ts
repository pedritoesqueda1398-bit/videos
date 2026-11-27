import timeline from "./timeline.json";
import type { Especie, Gesto } from "../personajes/Personaje";

export const FPS = timeline.fps;
export const INTRO = 36;
export const OUTRO = 75;
export const DURACION = INTRO + timeline.duracionFrames + OUTRO;

export type Linea = (typeof timeline.lineas)[number];
export const LINEAS: Linea[] = timeline.lineas;

export const ESPECIE: Record<string, Especie> = {
  MILITO: "milito",
  CHIVA: "chiva",
  CHIVITA: "chivita",
  MORA: "mora",
  TUZA: "tuza",
};

export const NOMBRE: Record<string, string> = {
  NARRADOR: "Narrador",
  MILITO: "Profe Milito (caricatura)",
  CHIVA: "La Chiva",
  CHIVITA: "Chivita",
  MORA: "Profe Mora (caricatura)",
  TUZA: "La Tuza",
};

export const COLOR: Record<string, string> = {
  NARRADOR: "#ffd21f",
  MILITO: "#ff4d63",
  CHIVA: "#ff8a9a",
  CHIVITA: "#ffb3c0",
  MORA: "#7fb2ff",
  TUZA: "#9fd0ff",
};

const GESTOS: Record<string, Gesto> = {
  serio: "normal",
  nerviosa: "triste",
  emocionado: "feliz",
  gritando: "enojado",
  pensativo: "confundido",
  preocupada: "triste",
  asustada: "triste",
  confundida: "confundido",
};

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
export const bocaDe = (p: string, f: number) => {
  const l = lineaEn(f);
  if (!l || l.personaje !== p) return 0;
  return l.boca[enDialogo(f) - l.inicioFrame] ?? 0;
};
export const gestoDe = (p: string, f: number): Gesto => {
  const l = ultimaLinea(f);
  if (!l || l.personaje !== p) return "normal";
  return GESTOS[l.acotacion] ?? "normal";
};
export const parpadea = (p: string, f: number) => {
  let h = 0;
  for (const c of p) h = (h * 31 + c.charCodeAt(0)) % 1000;
  return (f + h) % (70 + (h % 40)) < 4;
};
export const inicioDe = (n: number) => INTRO + LINEAS[n - 1].inicioFrame;
export const finDe = (n: number) => INTRO + LINEAS[n - 1].finFrame;

// ---- plan de planos (estilo sitcom: corte seco al que habla) -------------
export type Set = "chivas" | "pachuca" | "puerta" | "akron";
export type Plano = { set: Set; foco: string | "general"; zoom: number; sacude?: boolean };

export const PLANOS: Record<number, Plano> = {
  1: { set: "chivas", foco: "general", zoom: 1 },
  2: { set: "chivas", foco: "MILITO", zoom: 1.9 },
  3: { set: "chivas", foco: "CHIVA", zoom: 1.9 },
  4: { set: "chivas", foco: "MILITO", zoom: 1.6 },
  5: { set: "chivas", foco: "CHIVITA", zoom: 2.1 },
  6: { set: "chivas", foco: "general", zoom: 1.05 },
  7: { set: "chivas", foco: "CHIVITA", zoom: 2.1 },
  8: { set: "chivas", foco: "general", zoom: 1.05 },
  9: { set: "chivas", foco: "CHIVITA", zoom: 2.3 },
  10: { set: "chivas", foco: "MILITO", zoom: 2.6, sacude: true },
  11: { set: "pachuca", foco: "general", zoom: 1 },
  12: { set: "pachuca", foco: "MORA", zoom: 1.9 },
  13: { set: "puerta", foco: "general", zoom: 1 },
  14: { set: "puerta", foco: "general", zoom: 1.15 },
  15: { set: "pachuca", foco: "MORA", zoom: 1.7 },
  16: { set: "pachuca", foco: "TUZA", zoom: 1.9 },
  17: { set: "pachuca", foco: "MORA", zoom: 2.0 },
  18: { set: "pachuca", foco: "TUZA", zoom: 1.9 },
  19: { set: "chivas", foco: "CHIVA", zoom: 1.7 },
  20: { set: "akron", foco: "general", zoom: 1 },
  21: { set: "chivas", foco: "CHIVITA", zoom: 2.3 },
  22: { set: "chivas", foco: "MILITO", zoom: 2.9, sacude: true },
};

/** El plano vigente en un frame (cambia 3 frames antes de que hable el siguiente). */
export const planoEn = (f: number): { plano: Plano; n: number; desde: number } => {
  let n = 1;
  for (const l of LINEAS) if (INTRO + l.inicioFrame - 3 <= f) n = l.n;
  return { plano: PLANOS[n], n, desde: n === 1 ? INTRO : inicioDe(n) - 3 };
};
