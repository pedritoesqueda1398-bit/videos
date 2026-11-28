import React from "react";
import { Img, staticFile } from "remotion";
import rigs from "../../public/arte/rig/rig.json";

/**
 * Muñeco articulado de recortes (cut-out, como las series de TV de Flash/Toon Boom ~2010),
 * hecho con las vistas frontales de las hojas de modelo del usuario (escaladas x4 con IA):
 *   piernas (cadera) -> torso (inclinación) -> brazos (hombro + codo con articulación redonda)
 *   -> mangas (tapan el hombro) -> cabeza (cuello) con mandíbula que habla y párpados.
 */
export type IdRig = "conejo" | "chiva" | "aguila" | "diez";

export type PoseRig = {
  hombroI?: number; // grados; + = el brazo sube hacia fuera
  codoI?: number; // grados; + = el antebrazo sigue girando hacia fuera/arriba, - = hacia dentro
  hombroD?: number;
  codoD?: number;
  caderaI?: number; // + = la pierna se abre hacia fuera
  caderaD?: number;
  cabeza?: number; // inclinación (+ = horario)
  torso?: number; // inclinación del cuerpo desde la cadera
  boca?: number; // 0-1 apertura de la mandíbula
  parpadeo?: boolean;
  salto?: number; // px de pantalla hacia arriba
  aplasta?: number; // -1 (estira) .. 1 (aplasta)
};

type Pieza = { x: number; y: number; w: number; h: number };
type Dato = {
  w: number; h: number;
  piezas: Record<string, Pieza>;
  pivotes: Record<string, [number, number]>;
  codos: Record<string, { x: number; y: number; r: number; color: string }>;
  ojos: { cx: number; cy: number; rx: number; ry: number }[];
  parpado: string;
  boca: { dmax: number };
};
const R = rigs as unknown as Record<IdRig, Dato>;
const TINTA = "#181116";

export const medidasRig = (id: IdRig) => ({ w: R[id].w, h: R[id].h });

const Rot: React.FC<{ p: [number, number]; a: number; children: React.ReactNode }> = ({ p, a, children }) => (
  <div style={{ position: "absolute", inset: 0, transformOrigin: `${p[0]}px ${p[1]}px`, rotate: `${a}deg` }}>{children}</div>
);

const P: React.FC<{ id: IdRig; n: string; style?: React.CSSProperties }> = ({ id, n, style }) => {
  const d = R[id].piezas[n];
  if (!d) return null;
  return <Img src={staticFile(`arte/rig/${id}/${n}.png`)} style={{ position: "absolute", left: d.x, top: d.y, width: d.w, height: d.h, ...style }} />;
};

const Brazo: React.FC<{ id: IdRig; lado: "i" | "d"; hombro: number; codo: number }> = ({ id, lado, hombro, codo }) => {
  const d = R[id];
  const s = lado === "i" ? 1 : -1; // el lado izquierdo de la pantalla gira en sentido horario para abrirse
  const c = d.codos[lado];
  return (
    <Rot p={d.pivotes[`brazo_${lado}`]} a={hombro * s}>
      {c && (
        <div style={{ position: "absolute", left: c.x - c.r, top: c.y - c.r, width: c.r * 2, height: c.r * 2, borderRadius: "50%", background: c.color, boxShadow: `0 0 0 6px ${TINTA}` }} />
      )}
      <P id={id} n={`brazo_${lado}`} />
      {c && (
        <Rot p={d.pivotes[`codo_${lado}`]} a={codo * s}>
          <P id={id} n={`antebrazo_${lado}`} />
        </Rot>
      )}
    </Rot>
  );
};

type Props = { id: IdRig; alto: number; pose?: PoseRig; style?: React.CSSProperties };

export const Rig: React.FC<Props> = ({ id, alto, pose = {}, style }) => {
  const d = R[id];
  const k = alto / d.h;
  const cadera: [number, number] = [(d.pivotes.pierna_i[0] + d.pivotes.pierna_d[0]) / 2, (d.pivotes.pierna_i[1] + d.pivotes.pierna_d[1]) / 2];
  const ap = pose.aplasta ?? 0;
  const boca = Math.max(0, Math.min(1, pose.boca ?? 0));
  return (
    <div style={{ position: "relative", width: d.w * k, height: alto, ...style }}>
      <div
        style={{
          position: "absolute", left: 0, top: 0, width: d.w, height: d.h,
          transformOrigin: "0 0",
          transform: `translate(0px, ${-(pose.salto ?? 0)}px) scale(${k}) translate(${d.w / 2}px, ${d.h}px) scale(${1 + ap * 0.05}, ${1 - ap * 0.07}) translate(${-d.w / 2}px, ${-d.h}px)`,
        }}
      >
        {/* piernas (detrás del short) */}
        <Rot p={d.pivotes.pierna_i} a={pose.caderaI ?? 0}><P id={id} n="pierna_i" /></Rot>
        <Rot p={d.pivotes.pierna_d} a={-(pose.caderaD ?? 0)}><P id={id} n="pierna_d" /></Rot>
        {/* cuerpo */}
        <Rot p={cadera} a={pose.torso ?? 0}>
          <P id={id} n="torso" />
          <Brazo id={id} lado="i" hombro={pose.hombroI ?? 0} codo={pose.codoI ?? 0} />
          <Brazo id={id} lado="d" hombro={pose.hombroD ?? 0} codo={pose.codoD ?? 0} />
          <P id={id} n="manga_i" />
          <P id={id} n="manga_d" />
          <Rot p={d.pivotes.cabeza} a={pose.cabeza ?? 0}>
            <P id={id} n="boca_interior" />
            <P id={id} n="cabeza" />
            <P id={id} n="mandibula" style={{ translate: `0px ${boca * d.boca.dmax}px` }} />
            {pose.parpadeo && (
              <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={d.w} height={d.h}>
                {d.ojos.map((o, i) => (
                  <g key={i}>
                    <ellipse cx={o.cx} cy={o.cy} rx={o.rx + 5} ry={o.ry + 5} fill={d.parpado} />
                    <path d={`M${o.cx - o.rx - 2} ${o.cy + 2} Q${o.cx} ${o.cy + o.ry * 0.55} ${o.cx + o.rx + 2} ${o.cy + 2}`} fill="none" stroke={TINTA} strokeWidth={7} strokeLinecap="round" />
                  </g>
                ))}
              </svg>
            )}
          </Rot>
        </Rot>
      </div>
    </div>
  );
};

// ---- biblioteca de poses (actuación de serie de TV) ------------------------------------
export const POSES_RIG = {
  reposo: { hombroI: 4, hombroD: 4, codoI: -6, codoD: -6 },
  punoArriba: { hombroI: 4, codoI: -6, hombroD: 95, codoD: 85, cabeza: -4 },
  brazosArriba: { hombroI: 150, codoI: 20, hombroD: 150, codoD: 20, cabeza: 0 },
  jarras: { hombroI: 40, codoI: -105, hombroD: 40, codoD: -105, cabeza: 3 },
  encoge: { hombroI: 30, codoI: 70, hombroD: 30, codoD: 70, cabeza: 6 },
  senala: { hombroI: 4, codoI: -6, hombroD: 80, codoD: 0, cabeza: -3 },
  festejo: { hombroI: 120, codoI: 40, hombroD: 120, codoD: 40, caderaI: 8, caderaD: 8 },
} satisfies Record<string, PoseRig>;
export type NombrePoseRig = keyof typeof POSES_RIG;

/** Mezcla dos poses (k = 0..1, sin limitar para permitir rebote). */
export const mezclarPose = (a: PoseRig, b: PoseRig, k: number): PoseRig => {
  const claves = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof PoseRig>;
  const out: PoseRig = {};
  for (const c of claves) {
    if (c === "parpadeo") continue;
    const va = (a[c] as number | undefined) ?? 0;
    const vb = (b[c] as number | undefined) ?? 0;
    (out[c] as number) = va + (vb - va) * k;
  }
  return out;
};
