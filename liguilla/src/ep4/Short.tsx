import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Personaje } from "../personajes/Personaje";
import { visemaEn } from "../personajes/labios";
import { actuacionEn } from "../personajes/actuacion";
import {
  bocaDe, COLOR, enDialogo, DURACION, ESPECIE, finDe, gestoDe, inicioDe, INTRO, lineaEn, LINEAS, NOMBRE, OUTRO, parpadea, planoEn, Set, ultimaLinea,
} from "./datos";

const FUENTE = "Inter Display, Inter, sans-serif";
const TINTA = "#1d1420";
const PISO = 1450;

// posiciones en el set (coordenadas del mundo 1080x1920)
const POS: Record<string, { set: Set; left: number; ancho: number }> = {
  LEÓN: { set: "leon", left: 30, ancho: 470 },
  CACHORRO: { set: "leon", left: 650, ancho: 330 },
  MÁQUINA: { set: "estacion", left: 10, ancho: 520 },
  VAGONCITO: { set: "estacion", left: 620, ancho: 380 },
};
const cara = (q: string) => {
  const p = POS[q];
  const top = PISO - 1.72 * p.ancho;
  return { x: p.left + p.ancho / 2, y: top + 0.66 * p.ancho, top };
};

const Actor: React.FC<{ q: string }> = ({ q }) => {
  const f = useCurrentFrame();
  const p = POS[q];
  const actual = lineaEn(f);
  const habla = actual?.personaje === q;
  const visema = habla && actual ? visemaEn(actual.texto, actual.boca, enDialogo(f) - actual.inicioFrame) : "reposo";
  const giro = p.left + p.ancho / 2 < 540 ? 0.45 : -0.45;
  const proxima = LINEAS.find((x) => x.personaje === q && inicioDe(x.n) >= f);
  const falta = proxima ? inicioDe(proxima.n) - f : 99;
  const anticipa = !habla && falta <= 6 ? (6 - falta) / 6 : 0;
  const actuacion = actuacionEn(q, LINEAS, enDialogo(f), 30);
  const boca = bocaDe(q, f);
  const gesto = gestoDe(q, f);
  const l = ultimaLinea(f);
  const furia = 0;
  const lagrimas = q === "LEÓN" && habla && !!l && (l.n === 2 || l.n === 6);
  return (
    <div style={{ position: "absolute", left: p.left, top: cara(q).top, width: p.ancho, height: p.ancho * 1.8, translate: `0px ${habla ? -boca * 16 : 0}px` }}>
      <Personaje especie={ESPECIE[q]} boca={boca} parpadeo={parpadea(q, f)} gesto={gesto} habla={habla} t={f} furia={furia} visema={visema} giro={giro} anticipa={anticipa} actuacion={actuacion} lagrimas={lagrimas} />
    </div>
  );
};

// ---------- sets ------------------------------------------------------------
const Lockers: React.FC<{ a: string; b: string; pared: [string, string] }> = ({ a, b, pared }) => (
  <>
    <div style={{ position: "absolute", left: -500, top: -400, width: 2080, height: 1900, background: `linear-gradient(${pared[0]}, ${pared[1]})` }} />
    {Array.from({ length: 16 }).map((_, i) => (
      <div key={i} style={{ position: "absolute", left: -480 + i * 130, top: 820, width: 122, height: 540, background: i % 2 ? a : b, border: `7px solid ${TINTA}`, borderRadius: 8 }}>
        {[30, 52, 74].map((y) => <div key={y} style={{ position: "absolute", left: 22, right: 22, top: y, height: 8, background: TINTA, borderRadius: 4 }} />)}
        <div style={{ position: "absolute", right: 16, top: 250, width: 14, height: 46, background: TINTA, borderRadius: 6 }} />
      </div>
    ))}
    <div style={{ position: "absolute", left: -500, top: 1330, width: 2080, height: 46, background: "#b07a44", border: `7px solid ${TINTA}` }} />
    <div style={{ position: "absolute", left: -500, top: PISO - 20, width: 2080, height: 1000, background: "#d3d7e1", borderTop: `8px solid ${TINTA}` }} />
    {Array.from({ length: 17 }).map((_, i) => (
      <div key={`b${i}`} style={{ position: "absolute", left: -500 + i * 122, top: PISO - 12, width: 4, height: 990, background: "#b9bfcc" }} />
    ))}
  </>
);

const Pizarron: React.FC<{ left: number; items: { txt: string; ok?: boolean; tache?: boolean }[] }> = ({ left, items }) => (
  <div style={{ position: "absolute", left, top: 330, width: 560, height: 440, background: "#fbfbf6", border: `10px solid ${TINTA}`, borderRadius: 14, boxShadow: "0 0 0 12px #8a8f9c", fontFamily: "DejaVu Sans, sans-serif", padding: "26px 30px", boxSizing: "border-box" }}>
    {items.map((it, i) => (
      <div key={i} style={{ fontSize: 46, fontWeight: 700, color: it.tache ? "#d0102b" : "#1b3fa0", lineHeight: 1.25, textDecoration: it.tache ? "line-through" : "none", whiteSpace: "nowrap" }}>
        {it.txt} {it.ok === true ? <span style={{ color: "#18a34a" }}>✔</span> : it.ok === false ? <span style={{ color: "#d0102b" }}>✘✘✘</span> : null}
      </div>
    ))}
  </div>
);

const Pasto: React.FC<{ left: number; top: number; ancho: number; t: number; vendado?: boolean }> = ({ left, top, ancho, t, vendado }) => (
  <div style={{ position: "absolute", left, top, width: ancho, height: ancho * 0.45 }}>
    <svg viewBox="0 0 200 90" width="100%" height="100%" style={{ overflow: "visible" }}>
      <path d={`M0 90 L0 30 ${Array.from({ length: 20 }).map((_, i) => `L${i * 10 + 5} ${10 + Math.sin(t / 5 + i) * 3} L${i * 10 + 10} 30`).join(" ")} L200 90 Z`} fill="#33b552" stroke={TINTA} strokeWidth={5} strokeLinejoin="round" />
      <ellipse cx={75} cy={55} rx={9} ry={11} fill="#fff" stroke={TINTA} strokeWidth={4} />
      <ellipse cx={125} cy={55} rx={9} ry={11} fill="#fff" stroke={TINTA} strokeWidth={4} />
      <circle cx={75} cy={58} r={4} fill={TINTA} />
      <circle cx={125} cy={58} r={4} fill={TINTA} />
      <path d="M62 40 L86 46 M138 40 L114 46" stroke={TINTA} strokeWidth={4} />
      <path d="M85 80 Q100 68 115 80" fill="none" stroke={TINTA} strokeWidth={5} strokeLinecap="round" />
      {vendado && (
        <g>
          <rect x={20} y={22} width={44} height={16} rx={4} fill="#f5f0e6" stroke={TINTA} strokeWidth={3} transform="rotate(-20 42 30)" />
          <rect x={140} y={62} width={40} height={14} rx={4} fill="#f5f0e6" stroke={TINTA} strokeWidth={3} transform="rotate(15 160 69)" />
        </g>
      )}
    </svg>
  </div>
);

const Sueno: React.FC<{ f: number; desde: number; revienta: number | null }> = ({ f, desde, revienta }) => {
  const s = interpolate(f, [desde, desde + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(2)) });
  const pop = revienta !== null ? interpolate(f, [revienta, revienta + 5], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  if (s * pop <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 440, top: 690, width: 520, height: 260, scale: String(s * (revienta !== null && f >= revienta ? 1 + (1 - pop) * 0.4 : 1)), opacity: pop }}>
      <div style={{ position: "absolute", inset: 0, background: "#fff", border: `8px solid ${TINTA}`, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FUENTE, fontWeight: 900, color: TINTA, flexDirection: "column" }}>
        <div style={{ fontSize: 34, color: "#0f7a3a", whiteSpace: "nowrap" }}>SUEÑO DEL LEÓN</div>
        <div style={{ fontSize: 76, whiteSpace: "nowrap" }}>LEO 5-0 CAZ</div>
      </div>
      {[[10, 255, 46], [-40, 310, 30]].map(([x, y, r]) => (
        <div key={y} style={{ position: "absolute", left: x, top: y, width: r, height: r, borderRadius: "50%", background: "#fff", border: `6px solid ${TINTA}` }} />
      ))}
    </div>
  );
};

const SetLeon: React.FC = () => {
  const f = useCurrentFrame();
  const n = ultimaLinea(f)?.n ?? 0;
  const items: { txt: string; ok?: boolean; tache?: boolean }[] = [{ txt: "IDA: 0-4", tache: n >= 2 }];
  if (n >= 3) items.push({ txt: "NECESITAMOS: 5" });
  if (n >= 5) items.push({ txt: "4 = NO ALCANZA", tache: true });
  if (n >= 7) items.push({ txt: "ESPERANZA", ok: true });
  return (
    <>
      <Lockers a="#0f7a3a" b="#ffffff" pared={["#0e5a2e", "#063018"]} />
      <Pizarron left={490} items={items} />
      <Actor q="LEÓN" />
      <Actor q="CACHORRO" />
      {n >= 18 && <Sueno f={f} desde={inicioDe(18) + 15} revienta={n >= 19 ? inicioDe(19) + 40 : null} />}
    </>
  );
};

const SetEstacion: React.FC = () => {
  const f = useCurrentFrame();
  const n = ultimaLinea(f)?.n ?? 0;
  const freno = n === 16;
  const alarma = n === 14 || freno;
  return (
    <>
      <div style={{ position: "absolute", left: -500, top: -400, width: 2080, height: 1900, background: "linear-gradient(#7fb0e8,#cfe2f7)" }} />
      {/* techo de la estación */}
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: -480 + i * 260, top: 300, width: 30, height: 1150, background: "#4a5878", border: `6px solid ${TINTA}` }} />
      ))}
      <div style={{ position: "absolute", left: -500, top: 260, width: 2080, height: 70, background: "#4a5878", border: `7px solid ${TINTA}` }} />
      <div style={{ position: "absolute", left: 200, top: 560, width: 680, background: "#0d2a6b", border: `8px solid ${TINTA}`, borderRadius: 14, color: "#fff", fontFamily: FUENTE, fontWeight: 900, fontSize: 56, textAlign: "center", padding: "12px 0" }}>
        ESTACIÓN LA MÁQUINA
      </div>
      <div style={{ position: "absolute", left: 360, top: 700, width: 360, background: alarma && Math.floor(f / 6) % 2 ? "#e3122b" : "#ffd21f", border: `7px solid ${TINTA}`, borderRadius: 10, color: TINTA, fontFamily: FUENTE, fontWeight: 900, fontSize: 32, textAlign: "center", padding: "8px 0" }}>
        {alarma ? "⚠ ALERTA DE HISTORIAL" : "PRÓXIMA PARADA: SEMIS"}
      </div>
      {/* andén y vías */}
      <div style={{ position: "absolute", left: -500, top: PISO - 20, width: 2080, height: 1000, background: "#8b8f9c", borderTop: `8px solid ${TINTA}` }} />
      <div style={{ position: "absolute", left: -500, top: PISO + 30, width: 2080, height: 14, background: "#3a3f4a" }} />
      {Array.from({ length: 22 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: -480 + i * 100, top: PISO + 10, width: 50, height: 60, background: "#6b4a2a", border: `4px solid ${TINTA}` }} />
      ))}
      <Actor q="MÁQUINA" />
      <Actor q="VAGONCITO" />
      {freno &&
        Array.from({ length: 14 }).map((_, i) => {
          const fase = ((f * 2 + i * 7) % 20) / 20;
          return <div key={i} style={{ position: "absolute", left: 60 + (i % 7) * 70 + fase * 80, top: PISO - 40 - fase * 120, width: 14, height: 14, borderRadius: 7, background: i % 2 ? "#ffd21f" : "#ff7a1f", opacity: 1 - fase }} />;
        })}
    </>
  );
};

const SetBanorte: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <div style={{ position: "absolute", left: -500, top: -400, width: 2080, height: 1900, background: "linear-gradient(#0b1230,#2b2a5c)" }} />
      {Array.from({ length: 40 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: (i * 211) % 1080, top: (i * 97) % 600, width: 6, height: 6, borderRadius: 3, background: "#fff", opacity: 0.4 + 0.4 * Math.sin(f / 8 + i) }} />
      ))}
      <div style={{ position: "absolute", left: 140, top: 640, width: 800, height: 230, background: "#111", border: `10px solid ${TINTA}`, borderRadius: 30, boxShadow: "0 0 0 10px #ffd21f", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "DejaVu Sans Mono, monospace", fontWeight: 700, fontSize: 190, color: "#ffd21f", textShadow: "0 0 30px #ffd21f" }}>
        {Math.floor(f / 15) % 2 ? "21:00" : "21 00"}
      </div>
      <div style={{ position: "absolute", left: -300, top: 920, width: 1680, height: 1600, background: "linear-gradient(#e9e9ef,#a7a9b8)", borderRadius: "50% 50% 0 0 / 30% 30% 0 0", border: `10px solid ${TINTA}` }} />
      {Array.from({ length: 4 }).map((_, fila) =>
        Array.from({ length: 16 }).map((_, i) => {
          const salto = Math.max(0, Math.sin((f + i * 7 + fila * 11) / 5)) * 18;
          return <div key={`${fila}-${i}`} style={{ position: "absolute", left: -40 + i * 74 + (fila % 2) * 37, top: 1120 + fila * 80 - salto, width: 56, height: 56, borderRadius: "50%", background: (i + fila) % 3 === 0 ? "#0f7a3a" : "#1a49b8", border: `5px solid ${TINTA}` }} />;
        }),
      )}
      <div style={{ position: "absolute", left: 120, top: 1010, width: 840, textAlign: "center", fontFamily: FUENTE, fontWeight: 900, fontSize: 64, color: TINTA, background: "#ffd21f", border: `7px solid ${TINTA}`, rotate: "-2deg" }}>
        ESTADIO BANORTE
        <div style={{ position: "absolute", right: 30, top: -46, fontSize: 30, background: "#fff", padding: "0 10px", border: `4px solid ${TINTA}`, textDecoration: "line-through", rotate: "6deg" }}>AZTECA</div>
      </div>
      <Pasto left={370} top={1250} ancho={340} t={f} vendado />
      {[0, 1080].map((x) => (
        <div key={x} style={{ position: "absolute", left: x - 60, top: 800, width: 120, height: 70, background: "#fff7c2", border: `6px solid ${TINTA}`, boxShadow: "0 0 120px 50px rgba(255,247,194,0.5)" }} />
      ))}
    </>
  );
};

const ETIQUETA: Record<number, string> = {
  1: "LEÓN · VESTIDOR VERDE",
  9: "CDMX · ESTACIÓN LA MÁQUINA",
  17: "DOMINGO · ESTADIO BANORTE",
  18: "ESA NOCHE...",
};

const Camara: React.FC = () => {
  const f = useCurrentFrame();
  const { plano, n, desde } = planoEn(f);
  const prog = Math.min(1, (f - desde) / 120);
  // plano medio para que se vean los gestos; el primer plano extremo solo en los remates
  const s = (plano.sacude ? plano.zoom : Math.min(plano.zoom, 1.55)) * (1 + 0.035 * prog);
  const foco = plano.foco === "general" ? { x: 540, y: 1000 } : cara(plano.foco);
  const fy = plano.foco === "general" ? 1000 : foco.y + (plano.sacude ? 60 : 170);
  const sacude = plano.sacude && f - desde < 24 ? Math.sin(f * 2.9) * 22 * (1 - (f - desde) / 24) : 0;
  const tx = 540 - foco.x * s + sacude;
  const ty = 780 - fy * s + sacude * 0.6;
  const etiqueta = ETIQUETA[n];
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transformOrigin: "0 0", translate: `${tx}px ${ty}px`, scale: String(s) }}>
        {plano.set === "leon" && <SetLeon />}
        {plano.set === "estacion" && <SetEstacion />}
        {plano.set === "banorte" && <SetBanorte />}
      </div>
      {plano.sacude && f - desde < 10 && (
        <AbsoluteFill style={{ background: "repeating-conic-gradient(from 0deg at 50% 40%, rgba(255,255,255,0.35) 0deg 4deg, transparent 4deg 14deg)" }} />
      )}
      {etiqueta && (
        <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ background: "#ffd21f", color: TINTA, fontFamily: FUENTE, fontWeight: 900, fontSize: 40, padding: "10px 26px", border: `6px solid ${TINTA}`, rotate: "-2deg", opacity: interpolate(f, [desde, desde + 6], [0, 1], { extrapolateRight: "clamp" }) }}>
            {etiqueta}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

const Cabecera: React.FC = () => (
  <div style={{ position: "absolute", top: 90, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14, fontFamily: FUENTE }}>
    <div style={{ background: "#e3122b", color: "#fff", fontWeight: 900, fontSize: 34, padding: "6px 22px", border: `5px solid ${TINTA}`, borderRadius: 10, letterSpacing: 2 }}>
      ⚽ LA LIGUILLA AL MOMENTO · EP. 4
    </div>
    <div style={{ display: "flex", border: `6px solid ${TINTA}`, borderRadius: 14, overflow: "hidden", fontWeight: 900, fontSize: 46 }}>
      <div style={{ background: "#0f7a3a", color: "#fff", padding: "4px 22px" }}>LEO</div>
      <div style={{ background: "#fff", color: TINTA, padding: "4px 22px" }}>0 - 4</div>
      <div style={{ background: "#1a49b8", color: "#fff", padding: "4px 22px" }}>CAZ</div>
      <div style={{ background: TINTA, color: "#ffd21f", padding: "10px 16px", fontSize: 28 }}>IDA</div>
    </div>
  </div>
);

const Subtitulo: React.FC = () => {
  const f = useCurrentFrame();
  const l = lineaEn(f);
  if (!l) return null;
  const entra = interpolate(f, [INTRO + l.inicioFrame, INTRO + l.inicioFrame + 5], [0.85, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 50, right: 110, top: 1190, display: "flex", flexDirection: "column", alignItems: "center", fontFamily: FUENTE, scale: String(entra) }}>
      <div style={{ background: COLOR[l.personaje], color: TINTA, fontWeight: 900, fontSize: 30, padding: "4px 16px", border: `5px solid ${TINTA}`, borderRadius: 10, marginBottom: -6, zIndex: 2, letterSpacing: 1 }}>
        {NOMBRE[l.personaje].toUpperCase()}
      </div>
      <div style={{ background: "#fff", color: TINTA, fontWeight: 900, fontSize: 56, lineHeight: 1.12, textAlign: "center", padding: "18px 26px", border: `7px solid ${TINTA}`, borderRadius: 26, boxShadow: "0 10px 0 rgba(0,0,0,0.35)" }}>
        {l.texto}
      </div>
    </div>
  );
};

const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 12], [1.6, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.back(1.8)) });
  return (
    <AbsoluteFill style={{ fontFamily: FUENTE, alignItems: "center", justifyContent: "center", background: "linear-gradient(160deg,#1a49b8 0 50%,#0f7a3a 50% 100%)" }}>
      <div style={{ scale: String(s), textAlign: "center", color: "#fff", fontWeight: 900, lineHeight: 0.92, textShadow: `0 10px 0 ${TINTA}` }}>
        <div style={{ fontSize: 150 }}>CRUZ AZUL</div>
        <div style={{ fontSize: 110, color: "#ffd21f" }}>vs</div>
        <div style={{ fontSize: 170 }}>LEÓN</div>
        <div style={{ fontSize: 70, marginTop: 30, background: TINTA, color: "#ffd21f", padding: "8px 30px", rotate: "-3deg" }}>LA VUELTA</div>
      </div>
    </AbsoluteFill>
  );
};

const Cierre: React.FC = () => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 14], [0.6, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.back(2)) });
  return (
    <AbsoluteFill style={{ fontFamily: FUENTE, background: TINTA, alignItems: "center", justifyContent: "center", color: "#fff", textAlign: "center" }}>
      <div style={{ scale: String(s) }}>
        <div style={{ fontSize: 64, fontWeight: 800, color: "#ffd21f", letterSpacing: 6 }}>DOMINGO · 21:00</div>
        <div style={{ fontSize: 120, fontWeight: 900, lineHeight: 1 }}>ESTADIO<br />BANORTE</div>
        <div style={{ fontSize: 66, fontWeight: 900, marginTop: 50, background: "#e3122b", padding: "12px 30px", border: "6px solid #fff", rotate: "-2deg" }}>¿QUIÉN PASA? 👇</div>
      </div>
      <div style={{ position: "absolute", bottom: 330, left: 80, right: 80, fontSize: 28, opacity: 0.7 }}>
        Sátira. Personajes ficticios inspirados en la ida real de cuartos del Apertura 2026 (León 0-4 Cruz Azul). Voces sintéticas.
      </div>
    </AbsoluteFill>
  );
};

export const CruzAzulLeonShort: React.FC = () => {
  const cambios = LINEAS.filter((l, i) => i > 0 && planoSet(l.n) !== planoSet(LINEAS[i - 1].n)).map((l) => inicioDe(l.n));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Camara />
      <Cabecera />
      <Subtitulo />
      <Sequence name="Intro" durationInFrames={INTRO}>
        <Intro />
      </Sequence>
      <Sequence name="Cierre" from={DURACION - OUTRO}>
        <Cierre />
      </Sequence>

      <Audio name="Jingle" src={staticFile("audio/jingle.wav")} volume={0.5} />
      <Sequence name="Diálogo" from={INTRO}>
        <Audio src={staticFile("ep4/dialogo.wav")} />
      </Sequence>
      <Sequence name="Cama" from={INTRO} durationInFrames={DURACION - INTRO - OUTRO}>
        <Audio src={staticFile("audio/cama.wav")} loop volume={0.07} />
      </Sequence>
      {cambios.map((c) => (
        <Sequence key={c} name="Whoosh" from={c - 6} durationInFrames={20}>
          <Audio src={staticFile("audio/whoosh.wav")} volume={0.5} />
        </Sequence>
      ))}
      {[6, 14, 16].map((n) => (
        <Sequence key={n} name={`Golpe ${n}`} from={inicioDe(n)} durationInFrames={20}>
          <Audio src={staticFile("audio/golpe.wav")} volume={0.55} />
        </Sequence>
      ))}
      <Sequence name="Frenazo" from={inicioDe(16)} durationInFrames={finDe(16) - inicioDe(16) + 10}>
        <Audio src={staticFile("audio/silbato.wav")} volume={0.25} playbackRate={0.6} />
      </Sequence>
      <Sequence name="Alarma" from={inicioDe(14)} durationInFrames={finDe(16) - inicioDe(14)}>
        <Audio src={staticFile("audio/error.wav")} loop volume={0.12} />
      </Sequence>
      <Sequence name="Grada 17" from={inicioDe(17) - 3} durationInFrames={finDe(17) - inicioDe(17) + 3}>
        <Audio src={staticFile("audio/grada.wav")} volume={0.3} />
      </Sequence>
      <Sequence name="Pop sueño" from={inicioDe(19) + 40} durationInFrames={20}>
        <Audio src={staticFile("audio/golpe.wav")} volume={0.4} />
      </Sequence>
      <Sequence name="Ba-dum-tss final" from={finDe(19) + 1} durationInFrames={40}>
        <Audio src={staticFile("audio/badumtss.wav")} volume={0.5} />
      </Sequence>
      <Sequence name="Cierre jingle" from={DURACION - OUTRO}>
        <Audio src={staticFile("audio/jingle.wav")} volume={0.45} />
      </Sequence>
    </AbsoluteFill>
  );
};

const planoSet = (n: number) => {
  const { plano } = { plano: (planoEn(inicioDe(n) + 1)).plano };
  return plano.set;
};
