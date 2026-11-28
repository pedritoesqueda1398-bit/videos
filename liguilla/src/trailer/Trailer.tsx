import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { Muneco, IdMuneco, caraPara, Emocion } from "../estilo/Muneco";
import timeline from "./timeline.json";

const F = "Inter Display, Inter, sans-serif";
const TINTA = "#140d16";
const VOZ = 12; // frame en que empieza la voz
export const DUR_TRAILER = 300;

// boca de El Diez: abierta si hay voz fuerte en este frame
const diezAbre = (f: number) => {
  const d = f - VOZ;
  const l = timeline.lineas.find((x) => d >= x.inicioFrame && d < x.finFrame);
  if (!l) return false;
  const b = l.boca;
  const i = d - l.inicioFrame;
  return ((b[i - 1] ?? 0) + (b[i] ?? 0) + (b[i + 1] ?? 0)) / 3 > 0.4; // promedio: sin parpadeos de 1 frame
};

const Fondo: React.FC<{ color?: string }> = ({ color = "#1f47b5" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 38%, ${color} 0%, #08112e 72%)`, overflow: "hidden" }}>
      {/* rayos de velocidad que giran */}
      {Array.from({ length: 24 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: 540, top: 760, width: 1700, height: 26, background: "rgba(255,255,255,0.07)", transformOrigin: "0 50%", rotate: `${i * 15 + f * 0.8}deg` }} />
      ))}
      {[160, 540, 920].map((x, i) => (
        <div key={x} style={{ position: "absolute", left: x - 170, top: -60, width: 340, height: 1300, background: "linear-gradient(rgba(200,230,255,0.33), transparent 80%)", clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)", rotate: `${Math.sin(f / 20 + i) * 6}deg`, transformOrigin: "50% 0" }} />
      ))}
    </AbsoluteFill>
  );
};

const Cartel: React.FC<{ arriba: string; abajo: string; color: string; desde: number }> = ({ arriba, abajo, color, desde }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - desde, fps, config: { damping: 12, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1270, display: "flex", flexDirection: "column", alignItems: "center", translate: `${(1 - s) * -900}px 0px`, fontFamily: F, fontStyle: "italic" }}>
      <div style={{ background: color, color: "#fff", fontWeight: 900, fontSize: 104, padding: "0 40px", border: `8px solid ${TINTA}`, rotate: "-4deg", textShadow: `5px 5px 0 ${TINTA}`, letterSpacing: 2 }}>{arriba}</div>
      <div style={{ background: "#fff", color: TINTA, fontWeight: 900, fontSize: 58, padding: "4px 30px", border: `7px solid ${TINTA}`, rotate: "-4deg", marginTop: -6 }}>{abajo}</div>
    </div>
  );
};

/** Mascota que entra de golpe (zoom + sacudida) con su cara de emoción. */
const Golpe: React.FC<{ id: IdMuneco; emocion: Emocion; alto: number; top: number; desde: number; espejo?: boolean; abre?: (f: number) => boolean }> = ({ id, emocion, alto, top, desde, espejo, abre }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f - desde;
  const s = spring({ frame: t, fps, config: { damping: 10, stiffness: 260, mass: 0.6 } });
  const sacude = t < 8 ? Math.sin(t * 3) * (8 - t) * 2.5 : 0;
  const abierta = abre ? abre(f) : Math.floor(t / 4) % 2 === 0; // gritando: abre/cierra cada 4 frames
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", scale: String(0.6 + s * 0.4), translate: `${sacude}px 0px`, transformOrigin: "50% 100%" }}>
      <Muneco id={id} alto={alto} cara={caraPara(id, emocion, abierta)} t={f} acento={abre && abierta ? 0.6 : 0} espejo={espejo} />
    </div>
  );
};

const Flash: React.FC<{ en: number[] }> = ({ en }) => {
  const f = useCurrentFrame();
  const o = Math.max(0, ...en.map((c) => interpolate(f, [c, c + 5], [0.85, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) * (f >= c ? 1 : 0)));
  return <AbsoluteFill style={{ background: "#fff", opacity: o, pointerEvents: "none" }} />;
};

const Logo: React.FC<{ desde: number; top: number; ancho: number }> = ({ desde, top, ancho }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - desde, fps, config: { damping: 9, stiffness: 200 } });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", scale: String(Math.max(0, 2.2 - s * 1.2)), opacity: Math.min(1, s * 2) }}>
      <Img src={staticFile("arte/personajes/logos/el_diez.png")} style={{ width: ancho, filter: "drop-shadow(0 10px 0 rgba(0,0,0,0.45))" }} />
    </div>
  );
};

/** Muestra sus hijos sólo entre dos frames globales (sin reiniciar el contador, a diferencia de Sequence). */
const Tramo: React.FC<{ desde: number; hasta?: number; children: React.ReactNode }> = ({ desde, hasta = 1e9, children }) => {
  const f = useCurrentFrame();
  return f >= desde && f < hasta ? <>{children}</> : null;
};

export const TrailerElDiez: React.FC = () => {
  const f = useCurrentFrame();
  const cortes = [54, 78, 102, 126, 170, 206];
  return (
    <AbsoluteFill style={{ background: "#000", fontFamily: F }}>
      {/* 1. El Diez abre */}
      <Tramo desde={0} hasta={54}>
        <Fondo />
        <Golpe id="diez_chivas" emocion="feliz" alto={1500} top={330} desde={0} abre={diezAbre} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontWeight: 900, fontStyle: "italic", fontSize: 92, color: "#fff", textShadow: `6px 6px 0 ${TINTA}`, opacity: interpolate(f, [12, 18], [0, 1], { extrapolateRight: "clamp" }) }}>
          ¡SE DEFINE LA LIGUILLA!
        </div>
      </Tramo>
      {/* 2-4. Las tres mascotas, golpe a golpe */}
      <Tramo desde={54} hasta={78}>
        <Fondo color="#c99a12" />
        <Golpe id="aguila" emocion="grita" alto={1180} top={150} desde={54} />
        <Cartel arriba="EL ÁGUILA" abajo="AMÉRICA · IDA 0-0" color="#0b2a66" desde={56} />
      </Tramo>
      <Tramo desde={78} hasta={102}>
        <Fondo color="#b5102b" />
        <Golpe id="chiva" emocion="grita" alto={1250} top={120} desde={78} />
        <Cartel arriba="LA CHIVA" abajo="CHIVAS · IDA 1-2" color="#d0102b" desde={80} />
      </Tramo>
      <Tramo desde={102} hasta={126}>
        <Fondo color="#1a49b8" />
        <Golpe id="conejo" emocion="susto" alto={1300} top={90} desde={102} />
        <Cartel arriba="EL CONEJO" abajo="CRUZ AZUL · IDA 4-0" color="#1a49b8" desde={104} />
      </Tramo>
      {/* 5. La pregunta */}
      <Tramo desde={126} hasta={170}>
        <Fondo color="#3a2a8a" />
        <Golpe id="diez_chivas" emocion="grita" alto={1700} top={260} desde={126} abre={diezAbre} />
        <div style={{ position: "absolute", left: 40, right: 40, top: 130, textAlign: "center", fontWeight: 900, fontStyle: "italic", fontSize: 110, lineHeight: 1, color: "#ffd21f", textShadow: `6px 6px 0 ${TINTA}` }}>
          ¿QUIÉN PASA<br />A SEMIS?
        </div>
      </Tramo>
      {/* 6. Las tres gritan a la vez (pantalla dividida) */}
      <Tramo desde={170} hasta={206}>
        {([["aguila", "#c99a12", 0], ["chiva", "#b5102b", 640], ["conejo", "#1a49b8", 1280]] as const).map(([id, c, y]) => (
          <div key={id} style={{ position: "absolute", left: 0, right: 0, top: y, height: 640, overflow: "hidden", borderBottom: `10px solid ${TINTA}` }}>
            <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 40%, ${c}, #08112e 80%)` }} />
            <div style={{ position: "absolute", left: 0, right: 0, top: id === "aguila" ? 20 : -10, display: "flex", justifyContent: "center" }}>
              <Muneco id={id} alto={id === "aguila" ? 1000 : 1150} cara={caraPara(id, "grita", Math.floor((f - 170) / 3) % 2 === 0)} t={f} />
            </div>
          </div>
        ))}
      </Tramo>
      {/* 7. Cierre: todos + logo */}
      <Tramo desde={206}>
        <Fondo />
        <div style={{ position: "absolute", left: -70, top: 700 }}><Muneco id="aguila" alto={620} cara={caraPara("aguila", "burla", false)} t={f} /></div>
        <div style={{ position: "absolute", left: 700, top: 670 }}><Muneco id="conejo" alto={660} cara={caraPara("conejo", "feliz", false)} t={f} /></div>
        <div style={{ position: "absolute", left: 320, top: 690 }}><Muneco id="chiva" alto={640} cara={caraPara("chiva", "burla", false)} t={f} /></div>
        <Golpe id="diez_chivas" emocion="feliz" alto={900} top={1010} desde={206} abre={diezAbre} />
        <Logo desde={207} top={170} ancho={980} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 520, display: "flex", justifyContent: "center", opacity: interpolate(f, [222, 230], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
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
      <Sequence from={0} durationInFrames={DUR_TRAILER}>
        <Audio src={staticFile("audio/cama.wav")} volume={0.12} />
      </Sequence>
      {cortes.map((c) => (
        <Sequence key={c} from={c - 3} durationInFrames={18}>
          <Audio src={staticFile("audio/whoosh.wav")} volume={0.45} />
        </Sequence>
      ))}
      {[54, 78, 102, 207].map((c) => (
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
    </AbsoluteFill>
  );
};
