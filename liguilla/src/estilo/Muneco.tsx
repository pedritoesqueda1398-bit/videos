import React from "react";
import { Img, staticFile } from "remotion";
import datos from "../../public/arte/personajes/munecos.json";

/**
 * Muñeco de recortes (cut-out, como las series de TV de ~2010) hecho con el arte de las hojas
 * de modelo del usuario: cuerpo sin cabeza + cabeza intercambiable (expresiones). La boca habla
 * alternando la expresión cerrada y la abierta de cada emoción (animación limitada de 2 dibujos).
 */
export type IdMuneco = "conejo" | "aguila" | "chiva" | "diez_chivas" | "diez_azul";
export type Emocion = "normal" | "feliz" | "grita" | "burla" | "susto" | "enojado";

type Expr = { w: number; h: number; cabeza: number[] };
type Dato = { w: number; h: number; cabeza: number[]; exprs: Record<string, Expr> };
const D = datos as unknown as Record<IdMuneco, Dato>;

// [boca cerrada, boca abierta] por emoción (índices de las expresiones de cada hoja)
const CARAS: Record<IdMuneco, Partial<Record<Emocion, [string, string]>> & { normal: [string, string] }> = {
  conejo: { normal: ["expr1", "expr0"], feliz: ["expr3", "expr4"], grita: ["expr1", "expr0"], burla: ["expr3", "expr4"], susto: ["expr2", "expr2"], enojado: ["expr1", "expr0"] },
  aguila: { normal: ["expr0", "expr1"], feliz: ["expr2", "expr1"], grita: ["expr4", "expr5"], burla: ["expr2", "expr1"], susto: ["expr3", "expr3"], enojado: ["expr4", "expr5"] },
  chiva: { normal: ["expr3", "expr1"], feliz: ["expr5", "expr2"], grita: ["expr3", "expr1"], burla: ["expr5", "expr2"], susto: ["expr3", "expr1"], enojado: ["expr3", "expr1"] },
  diez_chivas: { normal: ["expr3", "expr0"], feliz: ["expr3", "expr2"], grita: ["expr3", "expr1"], burla: ["expr3", "expr2"], susto: ["expr3", "expr1"], enojado: ["expr3", "expr1"] },
  diez_azul: { normal: ["expr1", "expr0"], feliz: ["expr1", "expr2"], grita: ["expr1", "expr0"], burla: ["expr1", "expr2"], susto: ["expr3", "expr3"], enojado: ["expr1", "expr0"] },
};

// ajuste fino por personaje: escala extra y desplazamiento de la cabeza (px del héroe)
const AJUSTE: Record<IdMuneco, { s: number; dx: number; dy: number }> = {
  conejo: { s: 1.0, dx: 0, dy: 0 },
  aguila: { s: 1.0, dx: 0, dy: 0 },
  chiva: { s: 1.0, dx: 0, dy: 0 },
  diez_chivas: { s: 1.0, dx: 0, dy: 0 },
  diez_azul: { s: 1.0, dx: 0, dy: 0 },
};

export const caraPara = (id: IdMuneco, emocion: Emocion, abierta: boolean) => {
  const par = CARAS[id][emocion] ?? CARAS[id].normal;
  return par[abierta ? 1 : 0];
};

type Props = {
  id: IdMuneco;
  alto: number; // alto en px de pantalla
  cara?: string | null; // nombre de la expresión; null = cabeza original del héroe
  t?: number; // frame para la respiración
  acento?: number; // 0-1: asiente
  inclina?: number; // grados de inclinación de cabeza
  espejo?: boolean; // mirar hacia el otro lado
  style?: React.CSSProperties;
};

export const Muneco: React.FC<Props> = ({ id, alto, cara = null, t = 0, acento = 0, inclina = 0, espejo = false, style }) => {
  const d = D[id];
  const k = alto / d.h;
  const [hx0, hy0, hx1] = d.cabeza;
  const respira = Math.sin(t / 15);
  let cabeza: React.ReactNode = null;
  if (cara) {
    const e = d.exprs[cara];
    const [ex0, ey0, ex1] = e.cabeza;
    const a = AJUSTE[id];
    const s = ((hx1 - hx0) / (ex1 - ex0)) * a.s; // escala expresión -> héroe
    const left = (hx0 + hx1) / 2 - ((ex0 + ex1) / 2) * s + a.dx;
    const top = hy0 - ey0 * s + a.dy;
    const pivX = (hx0 + hx1) / 2, pivY = d.cabeza[3];
    cabeza = (
      <div style={{ position: "absolute", left: 0, top: 0, width: d.w * k, height: d.h * k, transformOrigin: `${pivX * k}px ${pivY * k}px`, rotate: `${inclina + acento * 4}deg`, translate: `0px ${acento * 6 * k + respira * 1.5 * k}px` }}>
        <Img src={staticFile(`arte/personajes/${id}/${cara}.png`)} style={{ position: "absolute", left: left * k, top: top * k, width: e.w * s * k, height: e.h * s * k }} />
      </div>
    );
  }
  return (
    <div style={{ position: "relative", width: d.w * k, height: alto, scale: espejo ? "-1 1" : undefined, ...style }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 100%", scale: `${1 - respira * 0.004} ${1 + respira * 0.008}` }}>
        <Img src={staticFile(`arte/personajes/${id}/${cara ? "cuerpo" : "heroe"}.png`)} style={{ position: "absolute", left: 0, top: 0, width: d.w * k, height: alto }} />
        {cabeza}
      </div>
    </div>
  );
};
