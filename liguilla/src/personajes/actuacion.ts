/**
 * Actuación estilo serie de TV con muñeco articulado (cut-out, Flash/Toon Boom ~2010):
 * biblioteca de poses de brazos (hombro, codo, mano), una pose clave por frase elegida por la
 * emoción, transición con anticipación + rebote (spring), "moving hold" en las pausas,
 * acentos de cabeza en los picos de voz y miradas (eye darts) para quien escucha.
 */
import { spring } from "remotion";

export type Mano = "abierta" | "puno" | "senala" | "pulgar" | "palma";
/** Un brazo: ángulo del hombro (0 = colgando, + = hacia fuera/arriba), del codo (relativo, + dobla hacia dentro), mano. */
export type Brazo = { h: number; c: number; mano: Mano };
export type PoseBrazos = { izq: Brazo; der: Brazo; hombros?: number; cabeza?: number };

export const POSES = {
  reposo: { izq: { h: 14, c: 8, mano: "abierta" }, der: { h: 14, c: 8, mano: "abierta" } },
  escucha: { izq: { h: 14, c: 6, mano: "abierta" }, der: { h: 38, c: 94, mano: "puno" } },
  explica: { izq: { h: 12, c: 6, mano: "abierta" }, der: { h: 26, c: 128, mano: "palma" } },
  explica2: { izq: { h: 26, c: 128, mano: "palma" }, der: { h: 26, c: 128, mano: "palma" } },
  senala: { izq: { h: 14, c: 8, mano: "abierta" }, der: { h: 88, c: 6, mano: "senala" }, cabeza: -2 },
  jarras: { izq: { h: 40, c: 96, mano: "puno" }, der: { h: 40, c: 96, mano: "puno" }, cabeza: -5 },
  triunfo: { izq: { h: 14, c: 8, mano: "abierta" }, der: { h: 150, c: 20, mano: "puno" }, cabeza: -6 },
  pulgar: { izq: { h: 14, c: 8, mano: "abierta" }, der: { h: 40, c: 100, mano: "pulgar" }, cabeza: -3 },
  encoge: { izq: { h: 24, c: -100, mano: "palma" }, der: { h: 24, c: -100, mano: "palma" }, hombros: 12, cabeza: 6 },
  desesperado: { izq: { h: 150, c: -78, mano: "abierta" }, der: { h: 150, c: -78, mano: "abierta" }, hombros: 6, cabeza: 8 },
  grita: { izq: { h: 120, c: 20, mano: "abierta" }, der: { h: 120, c: 20, mano: "abierta" }, cabeza: -8 },
  piensa: { izq: { h: 20, c: 96, mano: "puno" }, der: { h: 22, c: 160, mano: "senala" }, cabeza: 4 },
  miedo: { izq: { h: 30, c: 150, mano: "abierta" }, der: { h: 30, c: 150, mano: "abierta" }, hombros: 10, cabeza: 6 },
} satisfies Record<string, PoseBrazos>;
export type NombrePose = keyof typeof POSES;

/** Elige la pose clave de una frase: primero la emoción (acotación), luego la puntuación. */
export const poseDeFrase = (acotacion: string, texto: string, n: number): NombrePose => {
  const a = acotacion.toLowerCase();
  if (/desesperad|llorando/.test(a)) return "desesperado";
  if (/gritando|furios|enojad/.test(a)) return "grita";
  if (/orgullos|presumid/.test(a)) return n % 2 ? "jarras" : "triunfo";
  if (/confundid|pensativ/.test(a)) return n % 2 ? "piensa" : "encoge";
  if (/asustad|preocupad|nervios/.test(a)) return "miedo";
  if (/emocionad|feliz|sonriente/.test(a)) return n % 2 ? "pulgar" : "explica2";
  if (/^¿/.test(texto.trim()) || /\?\s*$/.test(texto)) return n % 3 === 0 ? "encoge" : "explica";
  if (/!\s*$/.test(texto)) return "senala";
  return n % 2 ? "explica" : "explica2";
};

type LineaMin = { n: number; personaje: string; texto: string; acotacion: string; inicioFrame: number; finFrame: number; boca: number[] };

const mezcla = (a: Brazo, b: Brazo, k: number): Brazo => ({ h: a.h + (b.h - a.h) * k, c: a.c + (b.c - a.c) * k, mano: k < 0.5 ? a.mano : b.mano });

/**
 * Pose actual de un personaje en el frame `d` del diálogo (frames relativos al audio).
 * Cambia de pose 4 frames antes de hablar (anticipación) y vuelve a "escucha" 10 frames después.
 */
export const actuacionEn = (quien: string, lineas: LineaMin[], d: number, fps: number) => {
  const mias = lineas.filter((l) => l.personaje === quien);
  // segmentos: cada frase propia trae su pose; entre frases, escucha
  type Seg = { desde: number; pose: NombrePose };
  const segs: Seg[] = [{ desde: -9999, pose: "reposo" }];
  for (const l of mias) {
    segs.push({ desde: l.inicioFrame - 4, pose: poseDeFrase(l.acotacion, l.texto, l.n) });
    segs.push({ desde: l.finFrame + 10, pose: "escucha" });
  }
  let i = 0;
  for (let k = 0; k < segs.length; k++) if (segs[k].desde <= d) i = k;
  const actual = segs[i];
  const previa = segs[Math.max(0, i - 1)];
  const t = d - actual.desde;
  // spring con poco amortiguamiento = rebote (overshoot) y asentamiento
  const k = spring({ frame: t, fps, config: { damping: 11, stiffness: 170, mass: 0.7 } });
  // anticipación: los primeros 3 frames retrocede un poco en sentido contrario
  const anti = t >= 0 && t < 3 ? -0.12 * Math.sin((t / 3) * Math.PI) : 0;
  const A = POSES[previa.pose] as PoseBrazos;
  const B = POSES[actual.pose] as PoseBrazos;
  const kk = Math.max(-0.2, k + anti);
  // moving hold: la pose respira (pequeña oscilación de hombro y codo)
  const vive = Math.sin((d + quien.length * 13) / 17) * 3;
  const izq = mezcla(A.izq, B.izq, kk);
  const der = mezcla(A.der, B.der, kk);
  izq.h += vive * 0.6; der.h += vive * 0.4; izq.c += vive * 0.5; der.c -= vive * 0.5;
  const hombros = (A.hombros ?? 0) + ((B.hombros ?? 0) - (A.hombros ?? 0)) * kk;
  const cabeza = (A.cabeza ?? 0) + ((B.cabeza ?? 0) - (A.cabeza ?? 0)) * kk;

  // acento: asiente en los picos de voz (máximos locales fuertes) y se recupera en 6 frames
  const hablando = mias.find((l) => d >= l.inicioFrame && d < l.finFrame);
  let acento = 0;
  if (hablando) {
    const local = d - hablando.inicioFrame;
    for (let j = Math.max(1, local - 6); j <= local; j++) {
      const b = hablando.boca;
      if (b[j] > 0.85 && b[j] >= (b[j - 1] ?? 0) && b[j] >= (b[j + 1] ?? 0)) acento = Math.max(acento, 1 - (local - j) / 6);
    }
  }
  // miradas: quien escucha cambia de punto (ojos, boca del otro) cada 1-2 s con saltos secos
  const tramo = Math.floor((d + quien.length * 7) / (30 + (quien.length % 4) * 9));
  const mirada = hablando ? 0 : [0, 0.25, -0.2, 0.1][tramo % 4];
  return { izq, der, hombros, cabeza, acento, mirada };
};
export type Actuacion = ReturnType<typeof actuacionEn>;
