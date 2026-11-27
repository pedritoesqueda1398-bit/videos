import timeline from "./timeline.json";
import type { Especie, Gesto } from "../personajes/Personaje";

export const FPS = timeline.fps;
export const INTRO = 36;
export const OUTRO = 75;
export const DURACION = INTRO + timeline.duracionFrames + OUTRO;

export type Linea = (typeof timeline.lineas)[number];
export const LINEAS: Linea[] = timeline.lineas;

export const ESPECIE: Record<string, Especie> = {
  LEÓN: "leon",
  CACHORRO: "cachorro",
  MÁQUINA: "tren",
  VAGONCITO: "vagon",
};

export const NOMBRE: Record<string, string> = {
  NARRADOR: "Narrador",
  LEÓN: "El León",
  CACHORRO: "Cachorro",
  MÁQUINA: "La Máquina",
  VAGONCITO: "Vagoncito",
};

export const COLOR: Record<string, string> = {
  NARRADOR: "#ffd21f",
  LEÓN: "#3ddc7a",
  CACHORRO: "#9ff0b8",
  MÁQUINA: "#5aa0ff",
  VAGONCITO: "#a9ccff",
};

const GESTOS: Record<string, Gesto> = {
  llorando: "triste",
  emocionado: "feliz",
  desesperado: "triste",
  feliz: "feliz",
  orgullosa: "presumido",
  preocupado: "triste",
  confundida: "confundido",
  asustada: "triste",
  gritando: "enojado",
  pensativo: "confundido",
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
export type Set = "leon" | "estacion" | "banorte";
export type Plano = { set: Set; foco: string | "general"; zoom: number; sacude?: boolean };

export const PLANOS: Record<number, Plano> = {
  1: { set: "leon", foco: "general", zoom: 1 },
  2: { set: "leon", foco: "LEÓN", zoom: 1.9 },
  3: { set: "leon", foco: "CACHORRO", zoom: 2.1 },
  4: { set: "leon", foco: "LEÓN", zoom: 2.4 },
  5: { set: "leon", foco: "CACHORRO", zoom: 2.0 },
  6: { set: "leon", foco: "LEÓN", zoom: 2.3, sacude: true },
  7: { set: "leon", foco: "CACHORRO", zoom: 2.0 },
  8: { set: "leon", foco: "LEÓN", zoom: 1.9 },
  9: { set: "estacion", foco: "general", zoom: 1 },
  10: { set: "estacion", foco: "MÁQUINA", zoom: 1.6 },
  11: { set: "estacion", foco: "VAGONCITO", zoom: 2.0 },
  12: { set: "estacion", foco: "MÁQUINA", zoom: 1.9 },
  13: { set: "estacion", foco: "VAGONCITO", zoom: 2.1 },
  14: { set: "estacion", foco: "MÁQUINA", zoom: 2.3, sacude: true },
  15: { set: "estacion", foco: "VAGONCITO", zoom: 2.3 },
  16: { set: "estacion", foco: "general", zoom: 1.05, sacude: true },
  17: { set: "banorte", foco: "general", zoom: 1 },
  18: { set: "leon", foco: "general", zoom: 1.1 },
  19: { set: "leon", foco: "CACHORRO", zoom: 2.0 },
};

/** El plano vigente en un frame (cambia 3 frames antes de que hable el siguiente). */
export const planoEn = (f: number): { plano: Plano; n: number; desde: number } => {
  let n = 1;
  for (const l of LINEAS) if (INTRO + l.inicioFrame - 3 <= f) n = l.n;
  return { plano: PLANOS[n], n, desde: n === 1 ? INTRO : inicioDe(n) - 3 };
};
