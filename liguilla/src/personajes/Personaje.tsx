import React, { useId } from "react";
import type { Visema } from "./labios";
import type { Actuacion, Brazo, Mano } from "./actuacion";

export type Especie =
  | "presentadora"
  | "diablo"
  | "zorro"
  | "rayado"
  | "rayadito"
  | "aguila"
  | "aguilita"
  | "tuza"
  | "chiva"
  | "leon"
  | "maquina"
  | "milito"
  | "mora"
  | "chivita"
  | "tren"
  | "vagon"
  | "cachorro";

export type Gesto = "normal" | "feliz" | "triste" | "presumido" | "confundido" | "enojado";

type Props = {
  especie: Especie;
  boca: number; // 0-1
  parpadeo: boolean;
  gesto: Gesto;
  habla: boolean;
  t: number; // frame, para movimientos secundarios
  lagrimas?: boolean;
  sinCuerpo?: boolean;
  furia?: number; // 0-1: cara roja y vapor
  visema?: Visema; // forma de boca (Preston Blair); sin ella, solo apertura
  giro?: number; // -1..1: vista de 3/4 (+ mira a la derecha)
  anticipa?: number; // 0-1: preparación antes de hablar (se agacha)
  actuacion?: Actuacion; // muñeco articulado: poses de brazos, hombros, acentos, miradas
};

// ---- muñeco articulado: brazo de dos segmentos + biblioteca de manos -------------------
const ManoDibujo: React.FC<{ mano: Mano; x: number; y: number; ang: number; lado: number; piel: string }> = ({ mano, x, y, ang, lado, piel }) => {
  // coordenadas locales: +y apunta a lo largo del antebrazo
  const rot = -ang * lado;
  const dedo = (dx: number, dy: number, largo: number, a: number, k: number) => (
    <g key={k} transform={`translate(${dx} ${dy}) rotate(${a})`}>
      <rect x={-6} y={-2} width={12} height={largo} rx={6} fill={piel} {...T} strokeWidth={4} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      {mano === "abierta" && [dedo(-11, 10, 20, 22, 0), dedo(-4, 13, 24, 6, 1), dedo(4, 13, 24, -6, 2), dedo(11, 10, 20, -22, 3), dedo(-15 * lado, 0, 18, 70 * lado, 4)]}
      {mano === "palma" && [dedo(-10, 8, 18, 30, 0), dedo(-2, 11, 21, 10, 1), dedo(6, 11, 21, -10, 2), dedo(13, 7, 17, -30, 3), dedo(-16 * lado, -2, 16, 90 * lado, 4)]}
      {mano === "senala" && dedo(0, 10, 34, 0, 0)}
      {mano === "pulgar" && <g transform={`rotate(${-rot})`}>{dedo(0, -8, 28, 180, 0)}</g>}
      <circle cx={0} cy={4} r={mano === "puno" || mano === "senala" || mano === "pulgar" ? 17 : 15} fill={piel} {...T} strokeWidth={5} />
      {(mano === "puno" || mano === "senala" || mano === "pulgar") && (
        <path d="M-10 10 q3 4 6 0 M-2 12 q3 4 6 0 M6 10 q3 4 6 0" fill="none" {...T} strokeWidth={2.5} />
      )}
    </g>
  );
};

const BrazoRig: React.FC<{ sx: number; sy: number; lado: number; b: Brazo; piel: string; manga: string }> = ({ sx, sy, lado, b, piel, manga }) => {
  const L1 = 74, L2 = 68;
  const r = (g: number) => (g * Math.PI) / 180;
  const ex = sx + lado * Math.sin(r(b.h)) * L1, ey = sy + Math.cos(r(b.h)) * L1;
  const a2 = b.h - b.c;
  const hx = ex + lado * Math.sin(r(a2)) * L2, hy = ey + Math.cos(r(a2)) * L2;
  const seg = (x1: number, y1: number, x2: number, y2: number, color: string, w: number) => (
    <>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={TINTA} strokeWidth={w + 9} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={w} strokeLinecap="round" />
    </>
  );
  return (
    <g>
      {seg(ex, ey, hx, hy, piel, 21)}
      {seg(sx, sy, ex, ey, piel, 23)}
      {seg(sx, sy, sx + (ex - sx) * 0.6, sy + (ey - sy) * 0.6, manga, 30)}
      <ManoDibujo mano={b.mano} x={hx} y={hy} ang={a2} lado={lado} piel={piel} />
    </g>
  );
};

const TINTA = "#1d1420";
const T = { stroke: TINTA, strokeWidth: 5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

type Paleta = { piel: string; sombra: string; camiseta: string[]; rayas?: "v" | "h"; short: string };
const PALETAS: Record<Especie, Paleta> = {
  presentadora: { piel: "#f2c29b", sombra: "#d89f77", camiseta: ["#2a3f8f"], short: "#1b2550" },
  diablo: { piel: "#e2403a", sombra: "#b22a28", camiseta: ["#d81f2a"], short: "#ffffff" },
  zorro: { piel: "#f08a2c", sombra: "#c9661a", camiseta: ["#c8102e", "#151515"], rayas: "v", short: "#151515" },
  rayado: { piel: "#e9b48c", sombra: "#c98f68", camiseta: ["#0d2a6b", "#ffffff"], rayas: "v", short: "#0d2a6b" },
  aguila: { piel: "#8a5a2b", sombra: "#6b4220", camiseta: ["#ffd21f"], short: "#14215c" },
  tuza: { piel: "#9a6b45", sombra: "#7a5133", camiseta: ["#123e8f", "#ffffff"], rayas: "h", short: "#123e8f" },
  chiva: { piel: "#f3eee6", sombra: "#d4cabb", camiseta: ["#d0102b", "#ffffff"], rayas: "v", short: "#102a6b" },
  leon: { piel: "#e6aa3c", sombra: "#c58524", camiseta: ["#0f7a3a"], short: "#ffffff" },
  maquina: { piel: "#a9b4c2", sombra: "#7d8898", camiseta: ["#1a49b8"], short: "#ffffff" },
  milito: { piel: "#efc29c", sombra: "#d39c74", camiseta: ["#1c1c22"], short: "#1c1c22" },
  mora: { piel: "#c98f68", sombra: "#a8714c", camiseta: ["#123e8f"], short: "#123e8f" },
  rayadito: { piel: "#e9b48c", sombra: "#c98f68", camiseta: ["#0d2a6b", "#ffffff"], rayas: "v", short: "#0d2a6b" },
  aguilita: { piel: "#8a5a2b", sombra: "#6b4220", camiseta: ["#ffd21f"], short: "#14215c" },
  tren: { piel: "#c9d3e3", sombra: "#9aa7bd", camiseta: ["#1a49b8"], short: "#1a49b8" },
  vagon: { piel: "#c9d3e3", sombra: "#9aa7bd", camiseta: ["#2f6be0"], short: "#2f6be0" },
  cachorro: { piel: "#efbd57", sombra: "#cf9a33", camiseta: ["#0f7a3a"], short: "#ffffff" },
  chivita: { piel: "#f3eee6", sombra: "#d4cabb", camiseta: ["#d0102b", "#ffffff"], rayas: "v", short: "#102a6b" },
};

const Ojos: React.FC<{ parpadeo: boolean; gesto: Gesto; robot?: boolean; t: number; mira: number; enfasis?: number }> = ({
  parpadeo, gesto, robot, t, mira, enfasis = 0,
}) => {
  if (robot) {
    const on = gesto === "enojado" ? "#ff3030" : "#5ef2ff";
    return (
      <g>
        {[-58, 58].map((x) => (
          <rect key={x} x={200 + x - 30} y={parpadeo ? 238 : 222} width={60} height={parpadeo ? 6 : 36} rx={8}
            fill={on} {...T} strokeWidth={6} />
        ))}
      </g>
    );
  }
  const cejas: Record<Gesto, [number, number]> = {
    normal: [0, 0], feliz: [-6, -6], triste: [14, 14], presumido: [-14, 8], confundido: [-14, 10], enojado: [-16, -16],
  };
  const [ci, cd] = cejas[gesto];
  return (
    <g>
      {[-1, 1].map((lado) => {
        const cx = 200 + lado * 56;
        const inclin = lado === -1 ? ci : cd;
        return (
          <g key={lado}>
            {parpadeo ? (
              <path d={`M${cx - 26} 236 Q${cx} 248 ${cx + 26} 236`} fill="none" {...T} strokeWidth={6} />
            ) : (
              <>
                <ellipse cx={cx} cy={234} rx={28} ry={34 + enfasis * 4} fill="#fff" {...T} strokeWidth={4.5} />
                <circle cx={cx + mira * 10} cy={240 + Math.sin(t / 23) * 2} r={11} fill={TINTA} />
                <circle cx={cx + mira * 10 - 4} cy={236 + Math.sin(t / 23) * 2} r={3.5} fill="#fff" />
              </>
            )}
            <path
              d={`M${cx - 28} ${194 - enfasis * 12 + (lado === -1 ? inclin : -inclin) * 0.6} Q${cx} ${184 - enfasis * 16} ${cx + 28} ${194 - enfasis * 12 - (lado === -1 ? inclin : -inclin) * 0.6}`}
              {...T} strokeWidth={9} fill="none"
              transform={gesto === "triste" ? `rotate(${lado * -14} ${cx} 194)` : gesto === "enojado" ? `rotate(${lado * 16} ${cx} 194)` : undefined}
            />
          </g>
        );
      })}
    </g>
  );
};

// Formas de boca por visema: [ancho, alto (abierta del todo), dientes arriba, dientes abajo, redonda]
const FORMAS: Record<Visema, { w: number; h: number; arriba: boolean; abajo: boolean; redonda: boolean }> = {
  reposo: { w: 30, h: 0, arriba: false, abajo: false, redonda: false },
  A: { w: 40, h: 58, arriba: true, abajo: false, redonda: false },
  E: { w: 44, h: 34, arriba: true, abajo: true, redonda: false },
  I: { w: 46, h: 20, arriba: true, abajo: true, redonda: false },
  O: { w: 26, h: 44, arriba: false, abajo: false, redonda: true },
  U: { w: 16, h: 24, arriba: false, abajo: false, redonda: true },
  MBP: { w: 30, h: 0, arriba: false, abajo: false, redonda: false },
  FV: { w: 34, h: 12, arriba: true, abajo: false, redonda: false },
  L: { w: 36, h: 36, arriba: true, abajo: false, redonda: false },
  C: { w: 38, h: 22, arriba: true, abajo: true, redonda: false },
};

const BocaVisema: React.FC<{ boca: number; gesto: Gesto; visema: Visema; dientes?: boolean }> = ({ boca, gesto, visema, dientes }) => {
  const f = FORMAS[visema];
  const y = 318;
  const sonrisa = gesto === "feliz" || gesto === "presumido" ? 10 : gesto === "triste" || gesto === "enojado" ? -9 : 0;
  const abre = Math.max(0.35, boca);
  const h = f.h * abre;
  if (h < 3) {
    // labios cerrados (M/B/P aprieta un poco más)
    const apriete = visema === "MBP" ? 4 : 0;
    return (
      <g>
        <path d={`M${200 - f.w - 6} ${y - sonrisa * 0.5} Q200 ${y + sonrisa + apriete} ${200 + f.w + 6} ${y - sonrisa * 0.5}`} fill="none" {...T} strokeWidth={6} />
        {visema === "MBP" && <path d={`M${200 - 14} ${y + 10} Q200 ${y + 16} ${214} ${y + 10}`} fill="none" {...T} strokeWidth={3} />}
        {dientes && <rect x={186} y={y - 2} width={28} height={20} rx={3} fill="#fff" {...T} strokeWidth={4} />}
      </g>
    );
  }
  const w = f.w;
  const d = f.redonda
    ? `M${200 - w} ${y + h * 0.5} C${200 - w} ${y - 4} ${200 + w} ${y - 4} ${200 + w} ${y + h * 0.5} C${200 + w} ${y + h + 4} ${200 - w} ${y + h + 4} ${200 - w} ${y + h * 0.5} Z`
    : `M${200 - w - 8} ${y - sonrisa * 0.5} Q200 ${y - 6} ${200 + w + 8} ${y - sonrisa * 0.5} Q${200 + w} ${y + h + sonrisa} 200 ${y + h + sonrisa} Q${200 - w} ${y + h + sonrisa} ${200 - w - 8} ${y - sonrisa * 0.5} Z`;
  return (
    <g>
      <defs>
        <clipPath id={`boca-${visema}-${Math.round(h)}`}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill="#5a1422" />
      <g clipPath={`url(#boca-${visema}-${Math.round(h)})`}>
        {h > 14 && <ellipse cx={200} cy={y + h + sonrisa + 4} rx={w * 0.7} ry={Math.min(16, h * 0.35)} fill="#e4606f" />}
        {visema === "L" && <ellipse cx={200} cy={y + 8} rx={w * 0.45} ry={10} fill="#e4606f" />}
        {f.arriba && <rect x={200 - w - 10} y={y - 10} width={(w + 10) * 2} height={14} fill="#fffaf0" />}
        {f.abajo && <rect x={200 - w - 10} y={y + h + sonrisa - 8} width={(w + 10) * 2} height={12} fill="#fffaf0" />}
      </g>
      {visema === "FV" && <path d={`M${200 - w} ${y + h + 2} Q200 ${y + h + 10} ${200 + w} ${y + h + 2}`} fill="none" {...T} strokeWidth={4} />}
      <path d={d} fill="none" {...T} strokeWidth={5} />
      {dientes && <rect x={186} y={y - 4} width={28} height={22} rx={3} fill="#fff" {...T} strokeWidth={4} />}
    </g>
  );
};

const Boca: React.FC<{ boca: number; gesto: Gesto; pico?: boolean; dientes?: boolean; robot?: boolean; visema?: Visema }> = ({
  boca, gesto, pico, dientes, robot, visema,
}) => {
  if (visema && !pico && !robot) return <BocaVisema boca={boca} gesto={gesto} visema={visema} dientes={dientes} />;
  const h = 6 + boca * 46;
  const y = 318;
  if (pico) {
    return (
      <g>
        <path d={`M150 ${292} Q200 270 250 292 L200 ${320} Z`} fill="#f5b400" {...T} strokeWidth={6} />
        <path d={`M160 ${300 + h * 0.4} Q200 ${318 + h} 240 ${300 + h * 0.4} L200 ${330} Z`} fill="#e09a00" {...T} strokeWidth={6} />
      </g>
    );
  }
  if (robot) {
    return (
      <g>
        <rect x={140} y={y - 6} width={120} height={14 + boca * 30} rx={6} fill="#20262e" {...T} strokeWidth={6} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={150 + i * 22} y={y} width={14} height={Math.max(3, 4 + boca * 24 * (0.5 + 0.5 * Math.sin(i * 1.7 + boca * 9)))} fill="#5ef2ff" />
        ))}
      </g>
    );
  }
  const sonrisa = gesto === "feliz" || gesto === "presumido" ? 12 : gesto === "triste" ? -10 : 0;
  return (
    <g>
      <path
        d={`M${168} ${y - sonrisa * 0.4} Q200 ${y + h + sonrisa} ${232} ${y - sonrisa * 0.4} Q200 ${y + Math.max(0, h * 0.25 - 4)} ${168} ${y - sonrisa * 0.4} Z`}
        fill="#6b1d2a" {...T} strokeWidth={6}
      />
      {h > 20 && <ellipse cx={200} cy={y + h * 0.62} rx={16} ry={Math.min(10, h * 0.18)} fill="#e4606f" />}
      {dientes && <rect x={186} y={y - 4} width={28} height={22} rx={3} fill="#fff" {...T} strokeWidth={5} />}
    </g>
  );
};

const Camiseta: React.FC<{ p: Paleta; id: string }> = ({ p, id }) => (
  <g>
    <defs>
      <clipPath id={`cam-${id}`}>
        <path d="M120 420 Q200 400 280 420 L300 530 L100 530 Z" />
      </clipPath>
    </defs>
    <path d="M120 420 Q200 400 280 420 L300 530 L100 530 Z" fill={p.camiseta[0]} />
    {p.rayas && (
      <g clipPath={`url(#cam-${id})`}>
        {Array.from({ length: 8 }).map((_, i) =>
          p.rayas === "v" ? (
            <rect key={i} x={100 + i * 50} y={400} width={25} height={140} fill={p.camiseta[1]} />
          ) : (
            <rect key={i} x={90} y={410 + i * 30} width={220} height={15} fill={p.camiseta[1]} />
          ),
        )}
      </g>
    )}
    <path d="M120 420 Q200 400 280 420 L300 530 L100 530 Z" fill="none" {...T} />
  </g>
);

// Nariz por personaje: el rasgo que más distingue una caricatura (Marcatoons: narices enormes)
// [largo, ancho de la bola, cuánto apunta hacia el giro]: caricatura = exagerar lo que distingue
const NARIZ: Partial<Record<Especie, [number, number, number]>> = {
  presentadora: [30, 12, 10],
  milito: [72, 25, 36],
  mora: [48, 31, 12],
  rayado: [60, 19, 30],
  rayadito: [30, 13, 12],
};
const Nariz: React.FC<{ n: [number, number, number]; g: number; piel: string; sombra: string }> = ({ n: [largo, ancho, punta], g, piel, sombra }) => {
  const x = 200 + g * 26;
  const y0 = 268;
  const yb = y0 + largo * 0.62;
  const px = x + g * punta;
  return (
    <g>
      <path d={`M${x - g * 4} ${y0} Q${x + g * punta * 0.4} ${y0 + largo * 0.35} ${px} ${yb - ancho * 0.6}`} fill="none" {...T} strokeWidth={4} />
      <ellipse cx={px} cy={yb} rx={ancho * 1.15} ry={ancho * 0.9} fill={piel} {...T} strokeWidth={5} />
      <path d={`M${px - ancho * 0.9} ${yb + ancho * 0.2} a${ancho * 0.9} ${ancho * 0.7} 0 0 0 ${ancho * 1.8} 0`} fill={sombra} opacity={0.55} />
      <ellipse cx={px - ancho * 0.4} cy={yb - ancho * 0.35} rx={ancho * 0.3} ry={ancho * 0.2} fill="#fff" opacity={0.6} />
      <path d={`M${px + g * ancho * 0.5 - 5} ${yb + ancho * 0.45} q5 4 10 0`} fill="none" {...T} strokeWidth={3} />
    </g>
  );
};

export const Personaje: React.FC<Props> = ({ especie, boca, parpadeo, gesto, habla, t, lagrimas, sinCuerpo, furia = 0, visema, giro = 0, anticipa = 0, actuacion }) => {
  const uid = useId().replace(/:/g, "");
  const p = PALETAS[especie];
  const respira = Math.sin(t / 12) * 3;
  const brazo = habla ? Math.sin(t / 4.5) * 22 : Math.sin(t / 20) * 4;
  const mira = giro !== 0 ? Math.sign(giro) * (habla ? 0.4 : 1) : habla ? 0 : 0.6;
  const enfasis = habla ? Math.max(0, (boca - 0.8) / 0.2) : 0;
  // estirar y encoger (squash & stretch): la mandíbula estira la cabeza al abrir
  const estira = habla ? boca * 0.04 : 0;
  // acción superpuesta: orejas, cuernos y pelo van 4 frames por detrás de la cabeza
  const retraso = habla ? Math.sin((t - 4) / 9) * 4.5 : Math.sin((t - 6) / 20) * 1.5;
  const robot = especie === "maquina";
  const ladeo = habla ? Math.sin(t / 9) * 3 : 0;

  // --- cabeza por especie -------------------------------------------------
  const cabeza = (() => {
    switch (especie) {
      case "tren":
      case "vagon":
        return (
          <g>
            {especie === "tren" && (
              <g>
                {[0, 1, 2].map((i) => {
                  const fase = ((t * (habla ? 1.6 : 0.8) + i * 12) % 36) / 36;
                  return <circle key={i} cx={262 + fase * 60} cy={40 - fase * 150} r={22 + fase * 40} fill="#f2f4f8" {...T} strokeWidth={5} opacity={1 - fase * 0.9} />;
                })}
                <path d="M235 120 L240 40 L290 40 L295 120 Z" fill="#2a2f3a" {...T} />
                <rect x={228} y={28} width={74} height={22} rx={6} fill="#2a2f3a" {...T} strokeWidth={6} />
              </g>
            )}
            <circle cx={200} cy={250} r={150} fill={p.camiseta[0]} {...T} />
            <circle cx={200} cy={250} r={128} fill={p.piel} {...T} strokeWidth={6} />
            <path d="M80 300 C110 370 160 380 200 380 C240 380 290 370 320 300 C290 345 250 360 200 360 C150 360 110 345 80 300 Z" fill={p.sombra} />
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <circle key={i} cx={200 + Math.cos(a) * 139} cy={250 + Math.sin(a) * 139} r={5} fill="#e8ecf4" />;
            })}
            {especie === "tren" && <circle cx={200} cy={112} r={22} fill={Math.floor(t / 10) % 2 ? "#fff7a8" : "#ffd21f"} {...T} strokeWidth={6} />}
          </g>
        );
      case "maquina":
        return (
          <g>
            <line x1={200} y1={110} x2={200} y2={60} {...T} />
            <circle cx={200} cy={52} r={14} fill={Math.floor(t / 8) % 2 ? "#ff3b3b" : "#ffd21f"} {...T} strokeWidth={6} />
            <rect x={70} y={110} width={260} height={270} rx={40} fill={p.piel} {...T} />
            <rect x={70} y={300} width={260} height={80} rx={30} fill={p.sombra} />
            <rect x={70} y={110} width={260} height={270} rx={40} fill="none" {...T} />
            {[95, 305].map((x) => <circle key={x} cx={x} cy={140} r={7} fill={TINTA} />)}
            <rect x={46} y={210} width={26} height={70} rx={8} fill={p.sombra} {...T} strokeWidth={6} />
            <rect x={328} y={210} width={26} height={70} rx={8} fill={p.sombra} {...T} strokeWidth={6} />
          </g>
        );
      default: {
        const orejas = (() => {
          if (especie === "zorro")
            return (
              <g>
                <path d="M95 170 L80 40 L175 115 Z" fill={p.piel} {...T} />
                <path d="M305 170 L320 40 L225 115 Z" fill={p.piel} {...T} />
                <path d="M100 150 L92 70 L150 115 Z" fill="#2a1a12" />
                <path d="M300 150 L308 70 L250 115 Z" fill="#2a1a12" />
              </g>
            );
          if (especie === "tuza")
            return (
              <g>
                <circle cx={95} cy={140} r={36} fill={p.piel} {...T} />
                <circle cx={305} cy={140} r={36} fill={p.piel} {...T} />
                <circle cx={95} cy={140} r={16} fill="#e7a7a0" />
                <circle cx={305} cy={140} r={16} fill="#e7a7a0" />
              </g>
            );
          if (especie === "cachorro")
            return (
              <g>
                {Array.from({ length: 10 }).map((_, i) => {
                  const a = (i / 10) * Math.PI * 2;
                  return <circle key={i} cx={200 + Math.cos(a) * 140} cy={250 + Math.sin(a) * 130} r={40} fill="#d07a2a" {...T} strokeWidth={6} />;
                })}
                <circle cx={110} cy={130} r={34} fill="#efbd57" {...T} />
                <circle cx={290} cy={130} r={34} fill="#efbd57" {...T} />
              </g>
            );
          if (especie === "leon")
            return (
              <g>
                {Array.from({ length: 16 }).map((_, i) => {
                  const a = (i / 16) * Math.PI * 2;
                  const r = 175 + Math.sin(t / 6 + i) * 4;
                  return <circle key={i} cx={200 + Math.cos(a) * r * 0.85} cy={245 + Math.sin(a) * r * 0.85} r={62} fill="#a8521c" {...T} strokeWidth={6} />;
                })}
              </g>
            );
          return null;
        })();
        const cuernos = (() => {
          if (especie === "diablo")
            return (
              <g>
                <path d="M120 140 Q95 70 130 40 Q130 100 165 120 Z" fill="#fff3d6" {...T} strokeWidth={6} />
                <path d="M280 140 Q305 70 270 40 Q270 100 235 120 Z" fill="#fff3d6" {...T} strokeWidth={6} />
              </g>
            );
          if (especie === "chivita")
            return (
              <g>
                <path d="M150 125 Q130 80 120 105 Q135 110 145 140 Z" fill="#9b8462" {...T} strokeWidth={6} />
                <path d="M250 125 Q270 80 280 105 Q265 110 255 140 Z" fill="#9b8462" {...T} strokeWidth={6} />
                <path d="M85 230 Q40 220 30 250 Q60 265 100 255 Z" fill={p.piel} {...T} strokeWidth={6} />
                <path d="M315 230 Q360 220 370 250 Q340 265 300 255 Z" fill={p.piel} {...T} strokeWidth={6} />
              </g>
            );
          if (especie === "chiva")
            return (
              <g>
                <path d="M130 130 Q70 60 40 120 Q80 95 110 160 Z" fill="#9b8462" {...T} strokeWidth={6} />
                <path d="M270 130 Q330 60 360 120 Q320 95 290 160 Z" fill="#9b8462" {...T} strokeWidth={6} />
                <path d="M85 230 Q40 220 30 250 Q60 265 100 255 Z" fill={p.piel} {...T} strokeWidth={6} />
                <path d="M315 230 Q360 220 370 250 Q340 265 300 255 Z" fill={p.piel} {...T} strokeWidth={6} />
              </g>
            );
          return null;
        })();
        const pelo = (() => {
          if (especie === "presentadora")
            return (
              <g>
                <path d="M70 290 Q40 120 200 85 Q360 120 330 290 L330 380 Q300 300 300 210 Q200 180 120 170 Q100 260 100 380 L70 380 Z" fill="#3a1f1a" {...T} />
              </g>
            );
          if (especie === "milito")
            return (
              <g>
                <path d="M78 215 Q80 110 200 100 Q322 110 322 215 Q300 150 200 152 Q105 150 78 215 Z" fill="#9a9aa2" {...T} />
                <path d="M92 300 C110 380 160 392 200 392 C240 392 290 380 308 300 C290 350 250 365 200 365 C150 365 110 350 92 300 Z" fill="#8c8c94" opacity={0.55} />
              </g>
            );
          if (especie === "mora")
            return (
              <g>
                <path d="M74 230 Q60 95 200 92 Q345 95 326 230 Q318 140 250 135 Q200 160 140 135 Q85 145 74 230 Z" fill="#17110e" {...T} />
                <g fill="none" {...T} strokeWidth={6}>
                  <circle cx={144} cy={236} r={44} />
                  <circle cx={256} cy={236} r={44} />
                  <line x1={188} y1={232} x2={212} y2={232} />
                </g>
              </g>
            );
          if (especie === "rayado")
            return <path d="M88 200 Q90 100 200 95 Q320 100 312 200 Q280 140 200 150 Q130 140 88 200 Z" fill="#2b1b12" {...T} />;
          if (especie === "rayadito")
            return (
              <g>
                <path d="M80 190 Q85 95 200 92 Q318 95 322 190 Z" fill="#0d2a6b" {...T} />
                <path d="M300 182 Q370 178 372 200 Q330 206 296 200 Z" fill="#0d2a6b" {...T} strokeWidth={6} />
                <circle cx={200} cy={92} r={12} fill="#fff" {...T} strokeWidth={5} />
              </g>
            );
          if (especie === "aguilita")
            return (
              <g>
                <path d="M150 130 L170 70 L190 120 L210 55 L230 120 L250 75 L262 132 Z" fill="#f4ecd8" {...T} strokeWidth={6} />
              </g>
            );
          if (especie === "aguila")
            return (
              <g>
                <path d="M110 140 L140 60 L170 125 L200 45 L230 125 L260 60 L290 140 Z" fill="#f4ecd8" {...T} strokeWidth={6} />
              </g>
            );
          return null;
        })();
        const cara = especie === "aguila" || especie === "aguilita" ? "#f4ecd8" : p.piel;
        return (
          <g>
            <g transform={`rotate(${retraso} 200 250)`}>
              {orejas}
              {cuernos}
            </g>
            <path d="M200 105 C315 105 340 190 335 255 C330 340 280 392 200 392 C120 392 70 340 65 255 C60 190 85 105 200 105 Z" fill={cara} {...T} />
            <path d="M80 300 C110 370 160 392 200 392 C240 392 290 370 320 300 C290 350 250 372 200 372 C150 372 110 350 80 300 Z" fill={especie === "aguila" || especie === "aguilita" ? "#ddd0b0" : p.sombra} />
            {(especie === "zorro" || especie === "tuza") && (
              <ellipse cx={200} cy={318} rx={74} ry={54} fill="#fbf1e2" {...T} strokeWidth={6} />
            )}
            {(especie === "chiva" || especie === "chivita") && <ellipse cx={200} cy={312} rx={70} ry={56} fill="#fde3cf" {...T} strokeWidth={6} />}
            {furia > 0 && (
              <path d="M200 105 C315 105 340 190 335 255 C330 340 280 392 200 392 C120 392 70 340 65 255 C60 190 85 105 200 105 Z" fill="#ff1f1f" opacity={furia * 0.55} />
            )}
            {(especie === "leon" || especie === "cachorro") && <ellipse cx={200} cy={312} rx={78} ry={56} fill="#f6d79a" {...T} strokeWidth={6} />}
            {pelo}
            {(especie === "zorro" || especie === "tuza" || especie === "chiva" || especie === "chivita" || especie === "leon" || especie === "cachorro") && (
              <ellipse cx={200} cy={290} rx={20} ry={14} fill={TINTA} />
            )}
            {especie === "diablo" && <path d="M170 372 L200 440 L230 372 Z" fill="#2a1a12" {...T} strokeWidth={5} />}
            {especie === "chiva" && <path d="M178 375 Q200 470 222 375 Z" fill="#e8e0d2" {...T} strokeWidth={6} />}
            {especie === "presentadora" && (
              <g>
                <circle cx={78} cy={300} r={10} fill="#ffd21f" {...T} strokeWidth={4} />
                <circle cx={322} cy={300} r={10} fill="#ffd21f" {...T} strokeWidth={4} />
              </g>
            )}
          </g>
        );
      }
    }
  })();

  const esTren = especie === "tren" || especie === "vagon";
  const giroRueda = t * (habla ? 9 : 2);
  const cuerpoTren = (
    <g>
      <rect x={60} y={390} width={280} height={220} rx={24} fill={p.camiseta[0]} {...T} />
      <rect x={60} y={390} width={280} height={40} rx={16} fill="#0d2a6b" {...T} strokeWidth={6} />
      <rect x={84} y={450} width={232} height={70} rx={12} fill="#ffffff" {...T} strokeWidth={6} />
      <text x={200} y={500} textAnchor="middle" fontFamily="Inter Display, Inter, sans-serif" fontWeight={900} fontSize={30} fill="#0d2a6b">
        {especie === "tren" ? "LA MÁQUINA" : "VAGÓN 2"}
      </text>
      {especie === "tren" && <path d="M40 600 L360 600 L300 650 L100 650 Z" fill="#d81f2a" {...T} strokeWidth={6} />}
      {[110, 200, 290].map((x) => (
        <g key={x} transform={`rotate(${giroRueda} ${x} 640)`}>
          <circle cx={x} cy={640} r={38} fill="#d81f2a" {...T} />
          <line x1={x - 30} y1={640} x2={x + 30} y2={640} stroke={TINTA} strokeWidth={6} />
          <line x1={x} y1={610} x2={x} y2={670} stroke={TINTA} strokeWidth={6} />
          <circle cx={x} cy={640} r={9} fill={TINTA} />
        </g>
      ))}
      <line x1={110} y1={640} x2={290} y2={640} stroke="#e8ecf4" strokeWidth={10} strokeLinecap="round" transform={`translate(0 ${Math.sin((giroRueda * Math.PI) / 180) * 18})`} />
      {actuacion ? (
        <g>
          <BrazoRig sx={72} sy={442 - actuacion.hombros} lado={-1} b={giro < 0 ? actuacion.der : actuacion.izq} piel="#e8ecf4" manga={p.camiseta[0]} />
          <BrazoRig sx={328} sy={442 - actuacion.hombros} lado={1} b={giro < 0 ? actuacion.izq : actuacion.der} piel="#e8ecf4" manga={p.camiseta[0]} />
        </g>
      ) : (
        <>
      <g transform={`rotate(${-brazo} 70 440)`}>
        <line x1={70} y1={440} x2={10} y2={520} {...T} strokeWidth={11} />
        <circle cx={8} cy={524} r={15} fill="#e8ecf4" {...T} strokeWidth={5} />
      </g>
      <g transform={`rotate(${brazo * 0.6} 330 440)`}>
        <line x1={330} y1={440} x2={390} y2={520} {...T} strokeWidth={11} />
        <circle cx={392} cy={524} r={15} fill="#e8ecf4" {...T} strokeWidth={5} />
      </g>
        </>
      )}
    </g>
  );

  const cuerpo = sinCuerpo ? null : esTren ? cuerpoTren : (
    <g>
      {/* piernas */}
      {[[168, 160 - (habla ? Math.sin(t / 5) * 3 : 0)], [232, 240]].map(([x1, x2], i) => (
        <g key={i}>
          <line x1={x1} y1={560} x2={x2} y2={655} stroke={TINTA} strokeWidth={30} strokeLinecap="round" />
          <line x1={x1} y1={560} x2={x2} y2={655} stroke={p.piel} strokeWidth={21} strokeLinecap="round" />
          <line x1={(x1 + x2 * 2) / 3} y1={600} x2={x2} y2={655} stroke={p.camiseta[0]} strokeWidth={21} strokeLinecap="round" />
          <line x1={(x1 + x2 * 2) / 3 - 1} y1={606} x2={(x1 + x2 * 2) / 3 + 1} y2={606} stroke={p.camiseta[1] ?? "#ffffff"} strokeWidth={21} />
        </g>
      ))}
      <path d="M118 672 Q120 648 160 650 L176 660 Q178 680 150 682 Q120 684 118 672 Z" fill="#1b1b1b" {...T} />
      <path d="M282 672 Q280 648 240 650 L224 660 Q222 680 250 682 Q280 684 282 672 Z" fill="#1b1b1b" {...T} />
      <rect x={120} y={515} width={160} height={55} rx={12} fill={p.short} {...T} />
      <Camiseta p={p} id={especie} />
      {/* brazos */}
      {actuacion ? (
        (() => {
          const espejo = giro < 0; // mirando a la izquierda: el brazo "activo" es el izquierdo
          const bi = espejo ? actuacion.der : actuacion.izq;
          const bd = espejo ? actuacion.izq : actuacion.der;
          const sy = 438 - actuacion.hombros;
          return (
            <g>
              <BrazoRig sx={126} sy={sy} lado={-1} b={bi} piel={robot ? p.sombra : p.piel} manga={p.camiseta[0]} />
              <BrazoRig sx={274} sy={sy} lado={1} b={bd} piel={robot ? p.sombra : p.piel} manga={p.camiseta[0]} />
            </g>
          );
        })()
      ) : (
        <>
      <g transform={`rotate(${-brazo} 125 435)`}>
        <line x1={125} y1={435} x2={60} y2={520} stroke={TINTA} strokeWidth={28} strokeLinecap="round" />
        <line x1={125} y1={435} x2={60} y2={520} stroke={robot ? p.sombra : p.piel} strokeWidth={19} strokeLinecap="round" />
        <line x1={125} y1={435} x2={103.33333333333333} y2={463.3333333333333} stroke={p.camiseta[0]} strokeWidth={24} strokeLinecap="round" />
        <circle cx={58} cy={524} r={19} fill={robot ? p.sombra : p.piel} {...T} strokeWidth={5} />
        <path d={`M48 510 q6 -8 12 0`} fill="none" {...T} strokeWidth={3} />
      </g>
      <g transform={`rotate(${brazo * 0.6} 275 435)`}>
        <line x1={275} y1={435} x2={340} y2={520} stroke={TINTA} strokeWidth={28} strokeLinecap="round" />
        <line x1={275} y1={435} x2={340} y2={520} stroke={robot ? p.sombra : p.piel} strokeWidth={19} strokeLinecap="round" />
        <line x1={275} y1={435} x2={296.6666666666667} y2={463.3333333333333} stroke={p.camiseta[0]} strokeWidth={24} strokeLinecap="round" />
        <circle cx={342} cy={524} r={19} fill={robot ? p.sombra : p.piel} {...T} strokeWidth={5} />
        <path d={`M332 510 q6 -8 12 0`} fill="none" {...T} strokeWidth={3} />
      </g>
        </>
      )}
      {(especie === "milito" || especie === "mora") && (
        <g>
          <path d="M160 425 L200 485 L240 425" fill="none" stroke="#e8e8e8" strokeWidth={6} />
          <rect x={186} y={480} width={30} height={20} rx={6} fill="#c9c9c9" {...T} strokeWidth={4} />
          <line x1={200} y1={420} x2={200} y2={530} stroke={especie === "milito" ? "#d0102b" : "#ffffff"} strokeWidth={10} />
        </g>
      )}
      {especie === "diablo" && (
        <path d={`M280 540 Q360 ${560 + Math.sin(t / 6) * 20} 350 470 L370 460 L355 495`} fill="none" {...T} strokeWidth={8} />
      )}
    </g>
  );

  const caraX = giro * 24;
  const caraS = 1 - Math.abs(giro) * 0.1;
  const nariz = NARIZ[especie];
  const sombra = (
    <g>
      {/* luz arriba-izquierda: la sombra es todo menos el círculo de luz (forma limpia, de cel) */}
      <path d={`M-100 -100 H500 V800 H-100 Z M${130 - giro * 40} 190 m-230 0 a230 230 0 1 0 460 0 a230 230 0 1 0 -460 0`} fillRule="evenodd" fill="#2b1a3a" opacity={0.2} />
      <path d={`M${110 - giro * 30} 150 q40 -50 110 -50`} fill="none" stroke="#ffffff" strokeWidth={9} strokeLinecap="round" opacity={0.3} />
    </g>
  );
  return (
    <svg viewBox="0 -20 400 720" width="100%" height="100%" style={{ overflow: "visible" }}>
      <style>{`.sil-${uid} * { fill: ${TINTA} !important; stroke: ${TINTA} !important; stroke-width: 16px !important; }
        .msk-${uid} * { fill: #fff !important; stroke: #fff !important; }`}</style>
      <defs>
        <mask id={`mc-${uid}`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={800} height={1100}>
          <g className={`msk-${uid}`}>{cabeza}</g>
        </mask>
        <mask id={`mb-${uid}`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={800} height={1100}>
          <g className={`msk-${uid}`}>{cuerpo}</g>
        </mask>
      </defs>
      <ellipse cx={200} cy={675} rx={120 + anticipa * 10} ry={18} fill="rgba(0,0,0,0.22)" />
      <g transform={`translate(0 ${respira + anticipa * 10})`}>
        {/* silueta: línea exterior gruesa, interior fina (jerarquía de línea) */}
        <g className={`sil-${uid}`}>{cuerpo}</g>
        {cuerpo}
        <g mask={`url(#mb-${uid})`}>{sombra}</g>
        <g transform={`translate(0 ${(actuacion?.acento ?? 0) * 9 - (actuacion?.hombros ?? 0) * 0.4}) rotate(${ladeo + anticipa * 4 + (actuacion?.cabeza ?? 0) * (giro < 0 ? -1 : 1) + (actuacion?.acento ?? 0) * 3} 200 380) translate(200 380) scale(${1 - estira * 0.5 + anticipa * 0.02} ${1 + estira - anticipa * 0.03}) translate(-200 -380)`}>
          <g className={`sil-${uid}`}>{cabeza}</g>
          {cabeza}
          <g mask={`url(#mc-${uid})`}>{sombra}</g>
          <g transform={`translate(${200 + caraX} 0) scale(${caraS} 1) translate(-200 0)`}>
            <Ojos parpadeo={parpadeo} gesto={gesto} robot={robot} t={t} mira={mira + (actuacion?.mirada ?? 0) * 2} enfasis={enfasis} />
            {nariz && <Nariz n={nariz} g={giro} piel={p.piel} sombra={p.sombra} />}
            <g transform={`translate(${nariz ? giro * 10 : 0} ${nariz ? Math.max(0, 268 + nariz[0] * 0.62 + nariz[1] * 0.9 - 306) : 0})`}>
              <Boca boca={boca} gesto={gesto} pico={especie === "aguila" || especie === "aguilita"} dientes={especie === "tuza"} robot={robot} visema={visema} />
            </g>
          </g>
          {lagrimas && (
            <g>
              {[0, 1].map((i) => {
                const fase = ((t + i * 11) % 22) / 22;
                return (
                  <g key={i}>
                    <path d={`M${144 - i * 2} ${262 + fase * 120} q-10 18 0 26 q10 -8 0 -26`} fill="#6fc6ff" {...T} strokeWidth={3} opacity={1 - fase} />
                    <path d={`M${256 + i * 2} ${262 + fase * 120} q-10 18 0 26 q10 -8 0 -26`} fill="#6fc6ff" {...T} strokeWidth={3} opacity={1 - fase} />
                  </g>
                );
              })}
            </g>
          )}
          {furia > 0.3 &&
            [0, 1, 2].map((i) => {
              const fase = ((t * 1.4 + i * 9) % 26) / 26;
              return (
                <g key={i} opacity={(1 - fase) * furia}>
                  <circle cx={70 - fase * 50} cy={170 - fase * 110} r={16 + fase * 26} fill="#ffffff" {...T} strokeWidth={4} />
                  <circle cx={330 + fase * 50} cy={170 - fase * 110} r={16 + fase * 26} fill="#ffffff" {...T} strokeWidth={4} />
                </g>
              );
            })}
          {gesto === "confundido" && (
            <path d="M330 150 q-14 24 0 34 q14 -10 0 -34" fill="#9ad8ff" {...T} strokeWidth={4} />
          )}
        </g>
      </g>
    </svg>
  );
};
