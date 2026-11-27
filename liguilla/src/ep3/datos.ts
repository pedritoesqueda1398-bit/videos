import timeline from "./timeline.json";
import type { Especie, Gesto } from "../personajes/Personaje";

export const FPS = timeline.fps;
export const INTRO = 36;
export const OUTRO = 75;
export const DURACION = INTRO + timeline.duracionFrames + OUTRO;

export type Linea = (typeof timeline.lineas)[number];
export const LINEAS: Linea[] = timeline.lineas;

export const ESPECIE: Record<string, Especie> = {
  RAYADO: "rayado",
  RAYADITO: "rayadito",
  ÁGUILA: "aguila",
  AGUILITA: "aguilita",
};

export const NOMBRE: Record<string, string> = {
  NARRADOR: "Narrador",
  RAYADO: "El Rayado (capitán)",
  RAYADITO: "Rayadito",
  ÁGUILA: "La Águila",
  AGUILITA: "Aguilita",
};

export const COLOR: Record<string, string> = {
  NARRADOR: "#ffd21f",
  RAYADO: "#7fb2ff",
  RAYADITO: "#b8d4ff",
  ÁGUILA: "#ffd21f",
  AGUILITA: "#ffe680",
};

const GESTOS: Record<string, Gesto> = {
  orgulloso: "presumido",
  confundido: "confundido",
  preocupado: "triste",
  asustado: "triste",
  orgullosa: "presumido",
  confundida: "confundido",
  preocupada: "triste",
  pensativa: "confundido",
  emocionada: "feliz",
  gritando: "enojado",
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
export type Set = "bus" | "america" | "banorte";
export type Plano = { set: Set; foco: string | "general"; zoom: number; sacude?: boolean };

export const PLANOS: Record<number, Plano> = {
  1: { set: "bus", foco: "general", zoom: 1 },
  2: { set: "bus", foco: "RAYADO", zoom: 1.9 },
  3: { set: "bus", foco: "RAYADITO", zoom: 2.1 },
  4: { set: "bus", foco: "RAYADO", zoom: 1.7 },
  5: { set: "bus", foco: "RAYADITO", zoom: 2.1 },
  6: { set: "bus", foco: "RAYADO", zoom: 2.5, sacude: true },
  7: { set: "america", foco: "general", zoom: 1 },
  8: { set: "america", foco: "ÁGUILA", zoom: 1.8 },
  9: { set: "america", foco: "AGUILITA", zoom: 2.3 },
  10: { set: "america", foco: "ÁGUILA", zoom: 2.5 },
  11: { set: "america", foco: "AGUILITA", zoom: 2.0 },
  12: { set: "america", foco: "ÁGUILA", zoom: 2.3 },
  13: { set: "america", foco: "AGUILITA", zoom: 1.8 },
  14: { set: "america", foco: "general", zoom: 1.08 },
  15: { set: "america", foco: "ÁGUILA", zoom: 1.6 },
  16: { set: "america", foco: "AGUILITA", zoom: 2.1 },
  17: { set: "america", foco: "ÁGUILA", zoom: 2.6, sacude: true },
  18: { set: "banorte", foco: "general", zoom: 1 },
  19: { set: "bus", foco: "RAYADITO", zoom: 2.1 },
  20: { set: "bus", foco: "RAYADO", zoom: 2.8, sacude: true },
};

/** El plano vigente en un frame (cambia 3 frames antes de que hable el siguiente). */
export const planoEn = (f: number): { plano: Plano; n: number; desde: number } => {
  let n = 1;
  for (const l of LINEAS) if (INTRO + l.inicioFrame - 3 <= f) n = l.n;
  return { plano: PLANOS[n], n, desde: n === 1 ? INTRO : inicioDe(n) - 3 };
};
