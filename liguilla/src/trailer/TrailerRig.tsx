import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Rig, IdRig, PoseRig, POSES_RIG, mezclarPose } from "../estilo/Rig";
import timeline from "./timeline.json";

/**
 * Tráiler de 10 s de «El Diez» con los muñecos articulados (recortes del arte del usuario).
 * Actuación: caen y aterrizan aplastándose, cambian de pose con rebote (spring), hablan con la
 * mandíbula sincronizada a la voz, parpadean, y nada se queda quieto (respiración y saltitos).
 */
const F = "Inter Display, Inter, sans-serif";
const TINTA = "#140d16";
const VOZ = 12;
const FPS = 30;
export const DUR_TRAILER_RIG = 300;

// ---------- actuación ------------------------------------------------------------------
const bocaVoz = (f: number) => {
  const d = f - VOZ;
  const l = timeline.lineas.find((x) => d >= x.inicioFrame && d < x.finFrame);
  if (!l) return 0;
  const i = d - l.inicioFrame;
  const m = ((l.boca[i - 1] ?? 0) + (l.boca[i] ?? 0) + (l.boca[i + 1] ?? 0)) / 3;
  return Math.max(0, Math.min(1, (m - 0.12) / 0.7));
};
const grita = (f: number, fase = 0) => 0.55 + 0.45 * Math.abs(Math.sin((f + fase) * 0.42));
const parpadea = (f: number, fase: number) => (f + fase) % 78 < 3;

/** Cae desde arriba y aterriza: devuelve altura (px de pantalla) y aplastamiento. */
const caida = (t: number) => {
  const s = spring({ frame: t, fps: FPS, config: { damping: 11, stiffness: 190, mass: 0.7 } });
  const h = 1 - s;
  return { salto: Math.max(0, h) * 1700, aplasta: Math.min(1, Math.max(0, -h) * 9) };
};

type Clave = { f: number; p: PoseRig };
/** Pose a pose con rebote: cada clave entra con un spring poco amortiguado (sobrepasa y asienta). */
const poseEn = (f: number, claves: Clave[]): PoseRig => {
  if (f < claves[0].f) return claves[0].p;
  let i = 0;
  for (let k = 0; k < claves.length; k++) if (claves[k].f <= f) i = k;
  if (i === 0) return claves[0].p;
  const k = spring({ frame: f - claves[i].f, fps: FPS, config: { damping: 10, stiffness: 210, mass: 0.6 } });
  return mezclarPose(claves[i - 1].p, claves[i].p, k);
};
/** Oscila entre dos poses (aleteo, puños al aire). */
const vaiven = (a: PoseRig, b: PoseRig, f: number, vel = 0.55) => mezclarPose(a, b, 0.5 + 0.5 * Math.sin(f * vel));
/** Respiración y balanceo: nada se queda congelado. */
const vida = (f: number, fase = 0): PoseRig => ({ cabeza: Math.sin((f + fase) / 13) * 2.5, torso: Math.sin((f + fase) / 19) * 1.2 });
const sumar = (...ps: PoseRig[]): PoseRig => {
  const out: Record<string, number> = {};
  for (const p of ps) for (const [c, v] of Object.entries(p)) if (typeof v === "number") out[c] = (out[c] ?? 0) + v;
  return out as PoseRig;
};

// ---------- escenografía -----------------------------------------------------------------
const Fondo: React.FC<{ color?: string }> = ({ color = "#1f47b5" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 38%, ${color} 0%, #08112e 72%)`, overflow: "hidden" }}>
      {Array.from({ length: 24 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: 540, top: 760, width: 1700, height: 26, background: "rgba(255,255,255,0.07)", transformOrigin: "0 50%", rotate: `${i * 15 + f * 0.8}deg` }} />
      ))}
      {[160, 540, 920].map((x, i) => (
        <div key={x} style={{ position: "absolute", left: x - 170, top: -60, width: 340, height: 1300, background: "linear-gradient(rgba(200,230,255,0.33), transparent 80%)", clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)", rotate: `${Math.sin(f / 20 + i) * 6}deg`, transformOrigin: "50% 0" }} />
      ))}
      {/* piso con brillo */}
      <div style={{ position: "absolute", left: -200, right: -200, top: 1560, height: 600, background: "radial-gradient(ellipse at 50% 0%, rgba(120,170,255,0.35), transparent 65%)" }} />
    </AbsoluteFill>
  );
};

const Sombra: React.FC<{ x: number; y: number; ancho: number; salto: number }> = ({ x, y, ancho, salto }) => (
  <div style={{ position: "absolute", left: x - ancho / 2, top: y - 18, width: ancho, height: 36, borderRadius: "50%", background: "rgba(0,0,0,0.38)", scale: String(Math.max(0.35, 1 - salto / 1400)) }} />
);

/** Un personaje parado en el piso: x = centro, piso = y de los pies (px de pantalla). */
const Actor: React.FC<{ id: IdRig; alto: number; x: number; piso: number; pose: PoseRig; sombra?: boolean }> = ({ id, alto, x, piso, pose, sombra = true }) => {
  const anchos: Record<IdRig, number> = { conejo: 461 / 1162, chiva: 489 / 1107, aguila: 662 / 1049, diez: 501 / 1160 };
  const w = alto * anchos[id];
  return (
    <>
      {sombra && <Sombra x={x} y={piso} ancho={w * 0.7} salto={pose.salto ?? 0} />}
      <div style={{ position: "absolute", left: x - w / 2, top: piso - alto }}>
        <Rig id={id} alto={alto} pose={pose} />
      </div>
    </>
  );
};

const Cartel: React.FC<{ arriba: string; abajo: string; color: string; desde: number; top?: number }> = ({ arriba, abajo, color, desde, top = 1330 }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - desde, fps: FPS, config: { damping: 12, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", flexDirection: "column", alignItems: "center", translate: `${(1 - s) * -900}px 0px`, fontFamily: F, fontStyle: "italic" }}>
      <div style={{ background: color, color: "#fff", fontWeight: 900, fontSize: 104, padding: "0 40px", border: `8px solid ${TINTA}`, rotate: "-4deg", textShadow: `5px 5px 0 ${TINTA}`, letterSpacing: 2 }}>{arriba}</div>
      <div style={{ background: "#fff", color: TINTA, fontWeight: 900, fontSize: 58, padding: "4px 30px", border: `7px solid ${TINTA}`, rotate: "-4deg", marginTop: -6 }}>{abajo}</div>
    </div>
  );
};

const Flash: React.FC<{ en: number[] }> = ({ en }) => {
  const f = useCurrentFrame();
  const o = Math.max(0, ...en.map((c) => (f >= c ? interpolate(f, [c, c + 5], [0.85, 0], { extrapolateRight: "clamp" }) : 0)));
  return <AbsoluteFill style={{ background: "#fff", opacity: o, pointerEvents: "none" }} />;
};

const Logo: React.FC<{ desde: number; top: number; ancho: number }> = ({ desde, top, ancho }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - desde, fps: FPS, config: { damping: 9, stiffness: 200 } });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", scale: String(Math.max(0, 2.2 - s * 1.2)), opacity: Math.min(1, s * 2) }}>
      <Img src={staticFile("arte/personajes/logos/el_diez.png")} style={{ width: ancho, filter: "drop-shadow(0 10px 0 rgba(0,0,0,0.45))" }} />
    </div>
  );
};

const Tramo: React.FC<{ desde: number; hasta?: number; children: React.ReactNode }> = ({ desde, hasta = 1e9, children }) => {
  const f = useCurrentFrame();
  return f >= desde && f < hasta ? <>{children}</> : null;
};

const Camara: React.FC<{ desde: number; dur: number; children: React.ReactNode; origen?: string }> = ({ desde, dur, children, origen = "50% 55%" }) => {
  const f = useCurrentFrame();
  const z = interpolate(f, [desde, desde + dur], [1, 1.07], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ scale: String(z), transformOrigin: origen }}>{children}</AbsoluteFill>;
};

const Titulo: React.FC<{ texto: React.ReactNode; desde: number; color?: string; top?: number; size?: number }> = ({ texto, desde, color = "#fff", top = 140, size = 96 }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - desde, fps: FPS, config: { damping: 10, stiffness: 240 } });
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top, textAlign: "center", fontFamily: F, fontWeight: 900, fontStyle: "italic", fontSize: size, lineHeight: 1, color, textShadow: `6px 6px 0 ${TINTA}`, scale: String(0.4 + s * 0.6), opacity: Math.min(1, s * 3) }}>
      {texto}
    </div>
  );
};

// ---------- el tráiler ------------------------------------------------------------------
export const TrailerRig: React.FC = () => {
  const f = useCurrentFrame();
  const cortes = [54, 78, 102, 126, 170, 206];
  const P = POSES_RIG;

  // 1) El Diez cae y presenta (0-54)
  const c1 = caida(f - 0);
  const diez1 = sumar(poseEn(f, [{ f: 0, p: P.reposo }, { f: 13, p: P.punoArriba }, { f: 44, p: P.senala }]), vida(f), { boca: bocaVoz(f), salto: c1.salto, aplasta: c1.aplasta });

  // 2-4) mascotas: caen, gritan y gesticulan
  const c2 = caida(f - 54), c3 = caida(f - 78), c4 = caida(f - 102);
  const aguila = sumar(vaiven(P.brazosArriba, { hombroI: 55, hombroD: 55 }, f, 0.9), vida(f, 7), { boca: grita(f), salto: c2.salto, aplasta: c2.aplasta });
  const chiva = sumar(vaiven(P.punoArriba, P.brazosArriba, f, 0.75), vida(f, 3), { boca: grita(f, 5), salto: c3.salto, aplasta: c3.aplasta });
  const conejo = sumar(poseEn(f, [{ f: 102, p: P.encoge }, { f: 110, p: P.brazosArriba }]), vida(f, 11), { boca: grita(f, 9), salto: c4.salto, aplasta: c4.aplasta, parpadeo: false });

  // 5) la pregunta (126-170): se encoge de hombros, ladea la cabeza
  const diez2 = sumar(poseEn(f, [{ f: 126, p: P.senala }, { f: 128, p: { ...P.encoge, cabeza: 9 } }, { f: 150, p: { ...P.jarras, cabeza: -4 } }]), vida(f), { boca: bocaVoz(f), parpadeo: parpadea(f, 30) });

  // 7) cierre (206-300): todos festejan dando saltitos; El Diez remata
  const hop = (fase: number, vel = 0.32) => ({ salto: Math.max(0, Math.sin((f + fase) * vel)) * 55 });
  const fiesta = (fase: number) => sumar(vaiven(P.festejo, P.brazosArriba, f + fase, 0.6), hop(fase), vida(f, fase), { boca: 0.35 + 0.35 * Math.abs(Math.sin((f + fase) * 0.3)), parpadeo: parpadea(f, fase * 3) });
  const c7 = caida(f - 206);
  const diez3 = sumar(poseEn(f, [{ f: 206, p: P.brazosArriba }, { f: 212, p: P.punoArriba }, { f: 240, p: P.festejo }]), vida(f), { boca: bocaVoz(f), salto: c7.salto + (f > 240 ? hop(0, 0.4).salto : 0), aplasta: c7.aplasta, parpadeo: parpadea(f, 50) });

  return (
    <AbsoluteFill style={{ background: "#000", fontFamily: F }}>
      <Tramo desde={0} hasta={54}>
        <Fondo />
        <Camara desde={0} dur={54}><Actor id="diez" alto={1260} x={540} piso={1820} pose={{ ...diez1, parpadeo: parpadea(f, 20) }} /></Camara>
        <Titulo texto="¡SE DEFINE LA LIGUILLA!" desde={12} />
      </Tramo>
      <Tramo desde={54} hasta={78}>
        <Fondo color="#c99a12" />
        <Camara desde={54} dur={24}><Actor id="aguila" alto={1080} x={540} piso={1300} pose={aguila} /></Camara>
        <Cartel arriba="EL ÁGUILA" abajo="AMÉRICA · IDA 0-0" color="#0b2a66" desde={56} />
      </Tramo>
      <Tramo desde={78} hasta={102}>
        <Fondo color="#b5102b" />
        <Camara desde={78} dur={24}><Actor id="chiva" alto={1120} x={540} piso={1300} pose={chiva} /></Camara>
        <Cartel arriba="LA CHIVA" abajo="CHIVAS · IDA 1-2" color="#d0102b" desde={80} />
      </Tramo>
      <Tramo desde={102} hasta={126}>
        <Fondo color="#1a49b8" />
        <Camara desde={102} dur={24}><Actor id="conejo" alto={1160} x={540} piso={1300} pose={conejo} /></Camara>
        <Cartel arriba="EL CONEJO" abajo="CRUZ AZUL · IDA 4-0" color="#1a49b8" desde={104} />
      </Tramo>
      <Tramo desde={126} hasta={170}>
        <Fondo color="#3a2a8a" />
        <Camara desde={126} dur={44}><Actor id="diez" alto={1320} x={540} piso={1860} pose={diez2} /></Camara>
        <Titulo texto={<>¿QUIÉN PASA<br />A SEMIS?</>} desde={127} color="#ffd21f" size={110} />
      </Tramo>
      <Tramo desde={170} hasta={206}>
        {([["aguila", "#c99a12", 0, 1250, 1290], ["chiva", "#b5102b", 640, 1180, 1215], ["conejo", "#1a49b8", 1280, 1120, 1150]] as const).map(([id, c, y, alto, piso], i) => (
          <div key={id} style={{ position: "absolute", left: 0, right: 0, top: y, height: 640, overflow: "hidden", borderBottom: `10px solid ${TINTA}` }}>
            <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 40%, ${c}, #08112e 80%)` }} />
            <Actor id={id} alto={alto} x={540} piso={piso} sombra={false}
              pose={sumar(vaiven(P.brazosArriba, id === "aguila" ? { hombroI: 50, hombroD: 50 } : P.punoArriba, f + i * 4, 1.0), vida(f, i * 5), { boca: grita(f, i * 3) })} />
          </div>
        ))}
      </Tramo>
      <Tramo desde={206}>
        <Fondo />
        <Actor id="aguila" alto={760} x={235} piso={1520} pose={fiesta(0)} />
        <Actor id="conejo" alto={800} x={850} piso={1530} pose={fiesta(9)} />
        <Actor id="chiva" alto={780} x={545} piso={1480} pose={fiesta(17)} />
        <Actor id="diez" alto={1000} x={540} piso={1900} pose={diez3} />
        <Logo desde={207} top={150} ancho={980} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 540, display: "flex", justifyContent: "center", opacity: interpolate(f, [222, 230], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ background: "#ffd21f", color: TINTA, fontWeight: 900, fontStyle: "italic", fontSize: 52, padding: "6px 30px", border: `8px solid ${TINTA}`, rotate: "-3deg", whiteSpace: "nowrap" }}>
            DOMINGO · SE DEFINEN LAS SEMIS
          </div>
        </div>
      </Tramo>
      <Flash en={cortes} />

      {/* sonido */}
      <Audio src={staticFile("audio/jingle.wav")} volume={0.5} />
      <Sequence from={VOZ}>
        <Audio src={staticFile("trailer/dialogo.wav")} volume={1} />
      </Sequence>
      <Sequence from={0} durationInFrames={DUR_TRAILER_RIG}>
        <Audio src={staticFile("audio/cama.wav")} volume={0.12} />
      </Sequence>
      {cortes.map((c) => (
        <Sequence key={c} from={c - 3} durationInFrames={18}>
          <Audio src={staticFile("audio/whoosh.wav")} volume={0.45} />
        </Sequence>
      ))}
      {[8, 62, 86, 110, 214].map((c) => (
        <Sequence key={`g${c}`} from={c} durationInFrames={18}>
          <Audio src={staticFile("audio/golpe.wav")} volume={0.55} />
        </Sequence>
      ))}
      <Sequence from={170} durationInFrames={36}>
        <Audio src={staticFile("audio/grada.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={207} durationInFrames={93}>
        <Audio src={staticFile("audio/jingle.wav")} volume={0.45} />
      </Sequence>
      <Sequence from={240} durationInFrames={60}>
        <Audio src={staticFile("audio/grada.wav")} volume={0.3} />
      </Sequence>
    </AbsoluteFill>
  );
};
