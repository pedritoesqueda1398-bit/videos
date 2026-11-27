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
  MILITO: { set: "chivas", left: 0, ancho: 440 },
  CHIVA: { set: "chivas", left: 400, ancho: 400 },
  CHIVITA: { set: "chivas", left: 765, ancho: 300 },
  MORA: { set: "pachuca", left: 40, ancho: 450 },
  TUZA: { set: "pachuca", left: 600, ancho: 420 },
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
  const furia = q === "MILITO" && l && (l.n === 10 || l.n === 22) && l.personaje === "MILITO" ? (l.n === 22 ? 1 : 0.7) : 0;
  return (
    <div style={{ position: "absolute", left: p.left, top: cara(q).top, width: p.ancho, height: p.ancho * 1.8, translate: `0px ${habla ? -boca * 16 : 0}px` }}>
      <Personaje especie={ESPECIE[q]} boca={boca} parpadeo={parpadea(q, f)} gesto={gesto} habla={habla} t={f} furia={furia} visema={visema} giro={giro} anticipa={anticipa} actuacion={actuacion} />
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

const SetChivas: React.FC = () => {
  const f = useCurrentFrame();
  const n = ultimaLinea(f)?.n ?? 0;
  const items: { txt: string; ok?: boolean; tache?: boolean }[] = [];
  if (n < 4) items.push({ txt: "X → O → ⚽" }, { txt: "O ← X  ↗" });
  if (n >= 4) items.push({ txt: "GANAR = PASAMOS" });
  if (n >= 6) items.push({ txt: "1-0", ok: true });
  if (n >= 8) items.push({ txt: "2-1", ok: true });
  if (n >= 10) items.push({ txt: "0-0", ok: false });
  if (n >= 21) items.splice(1, items.length - 1, { txt: "3-3 ???", tache: true });
  const caja = n === 19 ? interpolate(f, [inicioDe(19) + 30, inicioDe(19) + 42], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(2.2)) }) : 0;
  return (
    <>
      <Lockers a="#d0102b" b="#ffffff" pared={["#9e1024", "#5c0815"]} />
      <Pizarron left={40} items={items} />
      <div style={{ position: "absolute", left: 660, top: 380, width: 340, height: 110, background: "#fff", border: `7px solid ${TINTA}`, borderRadius: 12, fontFamily: FUENTE, fontWeight: 900, fontSize: 40, color: "#d0102b", display: "flex", alignItems: "center", justifyContent: "center", rotate: "3deg" }}>
        🏆 SUPERLÍDER
      </div>
      <Actor q="MILITO" />
      <Actor q="CHIVA" />
      <Actor q="CHIVITA" />
      {caja > 0 && (
        <div style={{ position: "absolute", left: 610, top: 1080, width: 270, height: 220, scale: String(caja), rotate: "-6deg", background: "#c8955a", border: `8px solid ${TINTA}`, borderRadius: 10, fontFamily: FUENTE, textAlign: "center", color: TINTA }}>
          <div style={{ height: 40, background: "#a8743d", borderBottom: `6px solid ${TINTA}` }} />
          <div style={{ fontWeight: 900, fontSize: 46, marginTop: 18 }}>PARTIDO</div>
          <div style={{ fontWeight: 800, fontSize: 30, marginTop: 6, background: "#fff", margin: "8px 20px", border: `4px solid ${TINTA}` }}>LLEGA: MARTES</div>
        </div>
      )}
    </>
  );
};

const SetPachuca: React.FC = () => {
  const f = useCurrentFrame();
  const n = ultimaLinea(f)?.n ?? 0;
  const items: { txt: string; ok?: boolean; tache?: boolean }[] = [{ txt: "PLAN A: IDRISSI", tache: n >= 12 }];
  if (n >= 15) items.push({ txt: "PLAN B: AGUANTAR", tache: n >= 16 });
  if (n >= 17) items.push({ txt: "PLAN C: QUE NO", tache: n >= 18 }, { txt: "SE ENTEREN", tache: n >= 18 });
  return (
    <>
      <Lockers a="#123e8f" b="#ffffff" pared={["#1a2f6b", "#0b1638"]} />
      <Pizarron left={490} items={items} />
      <Actor q="MORA" />
      <Actor q="TUZA" />
    </>
  );
};

const SetPuerta: React.FC = () => {
  const f = useCurrentFrame();
  const n = ultimaLinea(f)?.n ?? 0;
  const baile = Math.sin(f / 3.2);
  const roja = n === 14 && Math.floor((f - inicioDe(14)) / 10) % 2 === 0;
  return (
    <>
      <div style={{ position: "absolute", left: -500, top: -400, width: 2080, height: 1900, background: "linear-gradient(#e8dcc4,#cdbd9c)" }} />
      <div style={{ position: "absolute", left: -500, top: PISO - 20, width: 2080, height: 1000, background: "#8a6a4a", borderTop: `8px solid ${TINTA}` }} />
      {/* puerta */}
      <div style={{ position: "absolute", left: 250, top: 480, width: 580, height: 970, background: "#7b4a2a", border: `10px solid ${TINTA}`, borderRadius: "14px 14px 0 0" }}>
        <div style={{ position: "absolute", left: 90, top: 80, width: 380, height: 360, background: "#cfe8f5", border: `8px solid ${TINTA}`, overflow: "hidden" }}>
          {/* silueta bailando */}
          <div style={{ position: "absolute", left: 120 + baile * 40, top: 60, rotate: `${baile * 18}deg` }}>
            <div style={{ width: 110, height: 110, borderRadius: "50%", background: "#24303a", margin: "0 auto" }} />
            <div style={{ width: 90, height: 170, borderRadius: 30, background: "#24303a", margin: "6px auto" }} />
            <div style={{ position: "absolute", left: -50, top: 130, width: 210, height: 26, borderRadius: 13, background: "#24303a", rotate: `${-baile * 40}deg` }} />
          </div>
        </div>
        <div style={{ position: "absolute", left: 60, top: 500, width: 440, background: "#fff", border: `6px solid ${TINTA}`, padding: "14px 0", textAlign: "center", fontFamily: FUENTE, fontWeight: 900, fontSize: 40, color: TINTA, rotate: "-3deg" }}>
          NO MOLESTAR
          <div style={{ fontSize: 30, color: "#d0102b" }}>ENSAYANDO FESTEJO</div>
        </div>
        <div style={{ position: "absolute", right: 40, top: 560, width: 36, height: 36, borderRadius: "50%", background: "#ffd21f", border: `5px solid ${TINTA}` }} />
      </div>
      {/* luz bajo la puerta */}
      <div style={{ position: "absolute", left: 260, top: PISO - 24, width: 560, height: 30, background: roja ? "#ff2a2a" : "#fff3b0", boxShadow: roja ? "0 0 90px 40px rgba(255,30,30,0.7)" : "0 0 60px 20px rgba(255,243,176,0.6)" }} />
      {["♪", "♫", "♪"].map((s, i) => (
        <div key={i} style={{ position: "absolute", left: 830 + i * 60, top: 600 - ((f * 3 + i * 70) % 260), fontSize: 90, color: TINTA, opacity: 0.8 }}>{s}</div>
      ))}
    </>
  );
};

const SetAkron: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <div style={{ position: "absolute", left: -500, top: -400, width: 2080, height: 1900, background: "linear-gradient(#0b1230,#2b2a5c)" }} />
      {Array.from({ length: 40 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: (i * 211) % 1080, top: (i * 97) % 500, width: 6, height: 6, borderRadius: 3, background: "#fff", opacity: 0.4 + 0.4 * Math.sin(f / 8 + i) }} />
      ))}
      <div style={{ position: "absolute", left: 140, top: 640, width: 800, height: 230, background: "#111", border: `10px solid ${TINTA}`, borderRadius: 30, boxShadow: "0 0 0 10px #d0102b", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "DejaVu Sans Mono, monospace", fontWeight: 700, fontSize: 190, color: "#ff3b3b", textShadow: "0 0 30px #ff3b3b" }}>
        {Math.floor(f / 15) % 2 ? "19:07" : "19 07"}
      </div>
      {/* estadio */}
      <div style={{ position: "absolute", left: -300, top: 920, width: 1680, height: 1600, background: "linear-gradient(#e9e9ef,#a7a9b8)", borderRadius: "50% 50% 0 0 / 30% 30% 0 0", border: `10px solid ${TINTA}` }} />
      {Array.from({ length: 5 }).map((_, fila) =>
        Array.from({ length: 16 }).map((_, i) => {
          const salto = Math.max(0, Math.sin((f + i * 7 + fila * 11) / 5)) * 18;
          return <div key={`${fila}-${i}`} style={{ position: "absolute", left: -40 + i * 74 + (fila % 2) * 37, top: 1120 + fila * 80 - salto, width: 56, height: 56, borderRadius: "50%", background: (i + fila) % 2 ? "#d0102b" : "#ffffff", border: `5px solid ${TINTA}` }} />;
        }),
      )}
      <div style={{ position: "absolute", left: 120, top: 1010, width: 840, textAlign: "center", fontFamily: FUENTE, fontWeight: 900, fontSize: 58, color: "#fff", background: "#d0102b", border: `7px solid ${TINTA}`, rotate: "-2deg" }}>
        ESTADIO AKRON · AGOTADO
      </div>
      {[0, 1080].map((x) => (
        <div key={x} style={{ position: "absolute", left: x - 60, top: 800, width: 120, height: 70, background: "#fff7c2", border: `6px solid ${TINTA}`, boxShadow: "0 0 120px 50px rgba(255,247,194,0.5)" }} />
      ))}
    </>
  );
};

const ETIQUETA: Record<number, string> = {
  1: "GUADALAJARA · VESTIDOR DE CHIVAS",
  11: "PACHUCA · VESTIDOR DE LOS TUZOS",
  13: "EL CUARTO DE IDRISSI",
  20: "DOMINGO · ESTADIO AKRON",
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
        {plano.set === "chivas" && <SetChivas />}
        {plano.set === "pachuca" && <SetPachuca />}
        {plano.set === "puerta" && <SetPuerta />}
        {plano.set === "akron" && <SetAkron />}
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
      ⚽ LA LIGUILLA AL MOMENTO · EP. 2
    </div>
    <div style={{ display: "flex", border: `6px solid ${TINTA}`, borderRadius: 14, overflow: "hidden", fontWeight: 900, fontSize: 46 }}>
      <div style={{ background: "#123e8f", color: "#fff", padding: "4px 22px" }}>PAC</div>
      <div style={{ background: "#fff", color: TINTA, padding: "4px 22px" }}>2 - 1</div>
      <div style={{ background: "#d0102b", color: "#fff", padding: "4px 22px" }}>GDL</div>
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
    <AbsoluteFill style={{ fontFamily: FUENTE, alignItems: "center", justifyContent: "center", background: "linear-gradient(160deg,#d0102b 0 50%,#123e8f 50% 100%)" }}>
      <div style={{ scale: String(s), textAlign: "center", color: "#fff", fontWeight: 900, lineHeight: 0.92, textShadow: `0 10px 0 ${TINTA}` }}>
        <div style={{ fontSize: 170 }}>CHIVAS</div>
        <div style={{ fontSize: 110, color: "#ffd21f" }}>vs</div>
        <div style={{ fontSize: 150 }}>PACHUCA</div>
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
        <div style={{ fontSize: 64, fontWeight: 800, color: "#ffd21f", letterSpacing: 6 }}>DOMINGO · 19:07</div>
        <div style={{ fontSize: 120, fontWeight: 900, lineHeight: 1 }}>ESTADIO<br />AKRON</div>
        <div style={{ fontSize: 66, fontWeight: 900, marginTop: 50, background: "#e3122b", padding: "12px 30px", border: "6px solid #fff", rotate: "-2deg" }}>¿QUIÉN PASA? 👇</div>
      </div>
      <div style={{ position: "absolute", bottom: 330, left: 80, right: 80, fontSize: 28, opacity: 0.7 }}>
        Sátira. Caricaturas ficticias inspiradas en la ida real de cuartos del Apertura 2026. Voces sintéticas.
      </div>
    </AbsoluteFill>
  );
};

export const ChivasPachucaShort: React.FC = () => {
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
        <Audio src={staticFile("ep2/dialogo.wav")} />
      </Sequence>
      <Sequence name="Cama" from={INTRO} durationInFrames={DURACION - INTRO - OUTRO}>
        <Audio src={staticFile("audio/cama.wav")} loop volume={0.07} />
      </Sequence>
      {cambios.map((c) => (
        <Sequence key={c} name="Whoosh" from={c - 6} durationInFrames={20}>
          <Audio src={staticFile("audio/whoosh.wav")} volume={0.5} />
        </Sequence>
      ))}
      {[10, 22].map((n) => (
        <Sequence key={n} name={`Golpe ${n}`} from={inicioDe(n)} durationInFrames={20}>
          <Audio src={staticFile("audio/golpe.wav")} volume={0.55} />
        </Sequence>
      ))}
      <Sequence name="Grada 16" from={inicioDe(16)} durationInFrames={finDe(16) - inicioDe(16)}>
        <Audio src={staticFile("audio/grada.wav")} volume={0.35} />
      </Sequence>
      <Sequence name="Grada 20" from={inicioDe(20) - 3} durationInFrames={finDe(20) - inicioDe(20) + 3}>
        <Audio src={staticFile("audio/grada.wav")} volume={0.3} />
      </Sequence>
      <Sequence name="Silbato 14" from={inicioDe(14) + 4} durationInFrames={30}>
        <Audio src={staticFile("audio/silbato.wav")} volume={0.3} />
      </Sequence>
      <Sequence name="Ba-dum-tss 19" from={finDe(19) + 1} durationInFrames={40}>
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
