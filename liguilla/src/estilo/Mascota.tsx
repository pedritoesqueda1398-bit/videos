import React, { useId } from "react";
import type { Visema } from "../personajes/labios";

/**
 * Estilo "mascota deportiva de acción": formas angulosas, contorno grueso, sombreado de 3 tonos
 * con corte duro, luz de borde azul (estadio), anatomía atlética en busto. Mira a la derecha;
 * para mirar a la izquierda se refleja con `mira = -1`.
 */
export type Raza = "aguila" | "chiva" | "conejo";
export type Animo = "normal" | "feroz" | "burla" | "susto";

const TINTA = "#140d16";
const O = { stroke: TINTA, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

type Pal = { base: string; sombra: string; luz: string; extra: string; extra2: string; jersey: string[]; numero: string };
const PAL: Record<Raza, Pal> = {
  aguila: { base: "#d99a2b", sombra: "#9c6115", luz: "#ffd36a", extra: "#ffc928", extra2: "#d98a10", jersey: ["#ffd21f", "#10205c"], numero: "#10205c" },
  chiva: { base: "#f2efe8", sombra: "#bdb5a6", luz: "#ffffff", extra: "#8a6a45", extra2: "#5e4428", jersey: ["#d0102b", "#ffffff"], numero: "#10205c" },
  conejo: { base: "#c9d2e4", sombra: "#8592b0", luz: "#f1f5ff", extra: "#ffb3c4", extra2: "#ffffff", jersey: ["#1a49b8", "#ffffff"], numero: "#ffffff" },
};

// ---------------- cabezas (vista 3/4 mirando a la derecha) ----------------------------
const CABEZA: Record<Raza, { atras: string; forma: string; sombra: string; luz: string; detalles: (p: Pal) => React.ReactNode; ojo: [number, number]; boca: [number, number] }> = {
  aguila: {
    atras: "M150 92 L52 58 L118 122 L30 128 L108 162 L40 205 L118 205 L70 250 L140 238 Z",
    forma: "M128 258 C92 206 96 122 152 86 C204 54 272 70 302 116 C322 148 318 194 300 220 C280 252 222 282 172 288 Z",
    sombra: "M128 258 C108 228 102 196 108 168 C140 214 200 240 290 228 C270 256 220 282 172 288 Z",
    luz: "M160 96 C200 72 256 78 288 112 C250 96 205 94 168 112 Z",
    detalles: (p) => (
      <g>
        {/* plumas del cuello */}
        <path d="M128 252 L112 312 L146 286 L152 330 L178 292 L200 334 L216 292 L246 322 L252 274 Z" fill={p.base} {...O} strokeWidth={6} />
        <path d="M150 300 L152 330 L178 292 L200 334 L216 292 Z" fill={p.sombra} />
        {/* pico */}
        <path d="M268 156 C320 146 372 166 384 204 C388 226 370 244 352 240 C358 226 348 214 330 212 L272 216 Z" fill={p.extra} {...O} strokeWidth={7} />
        <path d="M300 200 C330 196 350 206 356 222 C360 214 360 206 352 200 C340 192 316 192 300 200 Z" fill={p.extra2} />
        <path d="M282 168 C306 160 336 162 356 174" fill="none" stroke="#fff6c8" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
        <ellipse cx={312} cy={176} rx={5} ry={3} fill={TINTA} />
      </g>
    ),
    ojo: [244, 160],
    boca: [312, 222],
  },
  chiva: {
    atras: "M140 118 C96 46 30 36 10 96 C40 70 78 80 104 150 Z M190 92 C170 30 110 6 70 40 C112 38 150 62 162 120 Z",
    forma: "M118 240 C96 190 104 130 150 102 C196 76 258 86 290 126 C306 146 330 170 350 196 C366 218 356 246 330 254 C300 262 270 258 250 266 C220 290 160 292 118 240 Z",
    sombra: "M118 240 C106 214 104 190 110 168 C150 220 220 238 300 236 C320 250 300 262 250 266 C220 290 160 292 118 240 Z",
    luz: "M156 110 C196 88 248 94 280 126 C240 112 200 112 166 128 Z",
    detalles: (p) => (
      <g>
        {/* oreja horizontal */}
        <path d="M128 168 C90 160 56 176 40 196 C76 200 110 194 136 186 Z" fill={p.base} {...O} strokeWidth={6} />
        <path d="M118 176 C92 176 70 186 58 194 C84 194 106 190 124 184 Z" fill={p.extra} opacity={0.6} />
        {/* barba de chivo */}
        <path d="M262 262 L250 322 L272 300 L280 340 L292 296 L310 318 L306 258 Z" fill={p.luz} {...O} strokeWidth={6} />
        <path d="M272 300 L280 340 L292 296 Z" fill={p.sombra} />
        {/* nariz */}
        <path d="M336 196 C350 200 354 214 344 220 C334 222 328 214 330 204 Z" fill="#3a2a2a" {...O} strokeWidth={4} />
      </g>
    ),
    ojo: [236, 150],
    boca: [316, 236],
  },
  conejo: {
    atras: "M168 104 C150 30 140 -40 172 -78 C206 -60 214 20 198 98 Z M222 100 C240 26 270 -40 306 -50 C326 -20 296 50 248 110 Z",
    forma: "M116 236 C92 186 106 120 160 96 C214 72 280 92 306 140 C322 168 346 186 348 214 C350 246 322 262 290 264 C260 290 170 294 116 236 Z",
    sombra: "M116 236 C104 212 102 186 108 164 C150 222 230 244 320 240 C312 256 296 262 290 264 C260 290 170 294 116 236 Z",
    luz: "M164 104 C206 84 262 92 294 134 C254 116 210 114 172 128 Z",
    detalles: (p) => (
      <g>
        <path d="M176 92 C164 28 160 -30 176 -60 C192 -40 194 20 190 92 Z" fill={p.extra} opacity={0.8} />
        <path d="M232 98 C248 38 272 -16 296 -32 C306 -8 284 46 246 104 Z" fill={p.extra} opacity={0.8} />
        {/* mejilla esponjada y bigotes */}
        <path d="M250 246 L230 262 L256 258 L246 276 L272 262 Z" fill={p.luz} {...O} strokeWidth={4} />
        <path d="M318 214 L384 200 M320 226 L388 228 M316 238 L376 256" stroke={TINTA} strokeWidth={3} />
        <path d="M330 196 C344 196 350 206 344 214 C336 218 326 212 326 204 Z" fill={p.extra} {...O} strokeWidth={4} />
      </g>
    ),
    ojo: [244, 160],
    boca: [312, 232],
  },
};

const Ojo: React.FC<{ x: number; y: number; animo: Animo; parpadeo: boolean; iris: string; mirada: number }> = ({ x, y, animo, parpadeo, iris, mirada }) => {
  const ceja = animo === "susto" ? -16 : animo === "burla" ? -4 : 6;
  if (parpadeo)
    return (
      <g>
        <path d={`M${x - 30} ${y + 2} Q${x} ${y + 12} ${x + 30} ${y + 2}`} fill="none" {...O} strokeWidth={6} />
        <path d={`M${x - 36} ${y - 22 + ceja} L${x + 34} ${y - 10}`} {...O} strokeWidth={11} />
      </g>
    );
  // ojo rasgado (forma de almendra inclinada), más abierto con susto
  const alto = animo === "susto" ? 22 : animo === "feroz" ? 12 : 16;
  return (
    <g transform={`translate(${x} ${y}) scale(1.35) translate(${-x} ${-y})`}>
      <path d={`M${x - 30} ${y - 4} Q${x - 6} ${y - alto - 10} ${x + 30} ${y - 6} Q${x + 8} ${y + alto} ${x - 30} ${y - 4} Z`} fill="#ffffff" {...O} strokeWidth={5} />
      <circle cx={x + 4 + mirada * 8} cy={y} r={11} fill={iris} {...O} strokeWidth={3} />
      <circle cx={x + 6 + mirada * 8} cy={y} r={5} fill={TINTA} />
      <circle cx={x + 1 + mirada * 8} cy={y - 4} r={3} fill="#ffffff" />
      {/* ceja gruesa en V */}
      <path d={`M${x - 38} ${y - 26 + ceja} L${x - 4} ${y - 20 + ceja * 0.3} L${x + 36} ${y - 6 - (animo === "burla" ? 10 : 0)}`} fill="none" {...O} strokeWidth={12} />
    </g>
  );
};

const ABRE: Record<Visema, number> = { reposo: 0, A: 1, E: 0.65, I: 0.4, O: 0.8, U: 0.45, MBP: 0, FV: 0.2, L: 0.6, C: 0.45 };

const Boca: React.FC<{ raza: Raza; x: number; y: number; abre: number; animo: Animo; p: Pal }> = ({ raza, x, y, abre, animo, p }) => {
  if (raza === "aguila") {
    // la mandíbula inferior del pico baja y gira
    return (
      <g transform={`rotate(${abre * 16} 276 214)`}>
        <path d="M276 214 L338 212 C344 226 330 238 300 244 Z" fill={p.extra2} {...O} strokeWidth={6} />
        {abre > 0.2 && <path d="M286 220 L328 218 C326 226 314 232 298 234 Z" fill="#7a1d2a" />}
      </g>
    );
  }
  const ancho = animo === "burla" || animo === "feroz" ? 58 : 46;
  const h = 6 + abre * 46;
  const sonr = animo === "susto" ? -6 : 8;
  return (
    <g>
      <path d={`M${x - ancho} ${y - sonr} Q${x} ${y + 6} ${x + 18} ${y - 4} L${x + 18} ${y - 4 + h * 0.3} Q${x - 6} ${y + h + 8} ${x - ancho} ${y - sonr} Z`} fill="#5a1220" {...O} strokeWidth={5} />
      {/* dientes / colmillos */}
      {raza === "conejo" ? (
        <path d={`M${x - 4} ${y - 2} L${x + 14} ${y - 4} L${x + 14} ${y + 16} L${x - 2} ${y + 18} Z M${x + 5} ${y - 3} L${x + 5} ${y + 17}`} fill="#ffffff" {...O} strokeWidth={3} />
      ) : (
        <path d={`M${x - ancho + 8} ${y - sonr + 2} L${x - ancho + 14} ${y - sonr + 12} L${x - ancho + 20} ${y - sonr + 3} M${x - 6} ${y + 2} L${x} ${y + 10} L${x + 6} ${y}`} fill="#ffffff" {...O} strokeWidth={2.5} />
      )}
      {h > 14 && <ellipse cx={x - 10} cy={y + h * 0.6} rx={14} ry={Math.min(8, h * 0.2)} fill="#e65b6e" />}
    </g>
  );
};

// ---------------- torso atlético con jersey ------------------------------------------
const Torso: React.FC<{ p: Pal; numero: string; uid: string }> = ({ p, numero, uid }) => (
  <g>
    {/* brazos: deltoide redondo, manga, bíceps */}
    {[-1, 1].map((l) => (
      <g key={l} transform={l === 1 ? "translate(400 0) scale(-1 1)" : undefined}>
        <path d="M70 420 C20 430 6 500 14 600 L92 600 C88 530 96 480 110 450 Z" fill={p.base} {...O} strokeWidth={7} />
        <path d="M14 600 C10 540 16 488 40 456 C34 510 40 560 52 600 Z" fill={p.sombra} />
        <path d="M60 372 C10 380 -6 440 14 478 L104 470 C112 430 100 396 60 372 Z" fill={p.jersey[0]} {...O} strokeWidth={7} />
        <path d="M14 478 L104 470 L102 486 L16 494 Z" fill={p.jersey[1]} {...O} strokeWidth={4} />
      </g>
    ))}
    <defs>
      <clipPath id={`j-${uid}`}>
        <path d="M60 600 L58 430 C62 360 120 318 200 312 C280 318 338 360 342 430 L340 600 Z" />
      </clipPath>
    </defs>
    <path d="M60 600 L58 430 C62 360 120 318 200 312 C280 318 338 360 342 430 L340 600 Z" fill={p.jersey[0]} />
    {p.jersey[1] && p.jersey[0] !== "#1a49b8" && p.jersey[0] !== "#ffd21f" && (
      <g clipPath={`url(#j-${uid})`}>
        {[70, 150, 230, 310].map((x) => <rect key={x} x={x} y={340} width={40} height={270} fill={p.jersey[1]} />)}
      </g>
    )}
    <g clipPath={`url(#j-${uid})`}>
      {/* sombra dura del lado contrario a la luz + pliegues */}
      <path d="M200 312 C280 318 338 360 342 430 L340 600 L250 600 C270 520 262 410 200 312 Z" fill="#000" opacity={0.22} />
      <path d="M90 420 C130 440 170 446 200 440 C230 446 270 440 310 420" fill="none" stroke="#000" strokeWidth={4} opacity={0.25} />
      <path d="M120 470 C150 500 190 505 220 490 M240 520 C270 540 300 535 320 520" fill="none" stroke="#000" strokeWidth={4} opacity={0.3} />
    </g>
    {/* cuello en V */}
    <path d="M160 318 L200 376 L240 318" fill={p.jersey[1] ?? "#fff"} {...O} strokeWidth={6} />
    <text x={140} y={540} fontFamily="Inter Display, Inter, sans-serif" fontWeight={900} fontSize={84} fill={p.numero} stroke={TINTA} strokeWidth={4} paintOrder="stroke">{numero}</text>
    {/* escudo inventado */}
    <path d="M262 420 L298 420 L298 452 C298 466 280 474 280 474 C280 474 262 466 262 452 Z" fill="#ffffff" {...O} strokeWidth={4} />
    <path d="M272 432 L288 432 M280 426 L280 462" stroke={p.jersey[0] === "#ffffff" ? "#333" : p.jersey[0]} strokeWidth={5} />
    <path d="M60 600 L58 430 C62 360 120 318 200 312 C280 318 338 360 342 430 L340 600" fill="none" {...O} strokeWidth={9} />
  </g>
);

type Props = { raza: Raza; visema?: Visema; boca?: number; animo?: Animo; parpadeo?: boolean; mira?: 1 | -1; mirada?: number; t?: number; numero?: string };

export const Mascota: React.FC<Props> = ({ raza, visema = "reposo", boca = 0, animo = "normal", parpadeo = false, mira = 1, mirada = 0, t = 0, numero = "10" }) => {
  const uid = useId().replace(/:/g, "");
  const p = PAL[raza];
  const c = CABEZA[raza];
  const abre = Math.max(ABRE[visema] * Math.max(0.4, boca), visema === "reposo" ? 0 : 0.1);
  const respira = Math.sin(t / 14) * 3;
  const iris = raza === "aguila" ? "#c9781a" : raza === "chiva" ? "#b8902a" : "#d0485a";
  return (
    <svg viewBox="0 -90 400 690" width="100%" height="100%" style={{ overflow: "visible" }}>
      <style>{`.sil-${uid} * { fill: ${TINTA} !important; stroke: ${TINTA} !important; stroke-width: 18px !important; }`}</style>
      <g transform={mira === -1 ? "translate(400 0) scale(-1 1)" : undefined}>
        <g transform={`translate(0 ${respira})`}>
          <g className={`sil-${uid}`}>
            <Torso p={p} numero={numero} uid={`s${uid}`} />
          </g>
          <Torso p={p} numero={numero} uid={uid} />
        </g>
        <g transform={`translate(0 ${48 + respira * 1.3}) rotate(${Math.sin(t / 11) * 2} 200 300)`}>
          <path d="M150 240 L150 300 C170 316 236 316 256 300 L256 236 Z" fill={p.sombra} {...O} strokeWidth={7} />
          {/* silueta gruesa de la cabeza */}
          <g style={{}}>
            <path d={c.atras} fill={TINTA} stroke={TINTA} strokeWidth={18} strokeLinejoin="round" />
            <path d={c.forma} fill={TINTA} stroke={TINTA} strokeWidth={18} strokeLinejoin="round" />
          </g>
          <path d={c.atras} fill={raza === "chiva" ? p.extra : raza === "conejo" ? p.base : p.sombra} {...O} strokeWidth={6} />
          <path d={c.forma} fill={p.base} {...O} strokeWidth={6} />
          <path d={c.sombra} fill={p.sombra} />
          <path d={c.luz} fill={p.luz} />
          {/* luz de borde azul del estadio */}
          <path d={c.forma} fill="none" stroke="#5fb4ff" strokeWidth={5} strokeDasharray="0 260 220 2000" opacity={0.85} />
          <path d={c.forma} fill="none" {...O} strokeWidth={7} />
          {c.detalles(p)}
          <Ojo x={c.ojo[0]} y={c.ojo[1]} animo={animo} parpadeo={parpadeo} iris={iris} mirada={mirada} />
          <Boca raza={raza} x={c.boca[0]} y={c.boca[1]} abre={abre} animo={animo} p={p} />
        </g>
      </g>
    </svg>
  );
};
