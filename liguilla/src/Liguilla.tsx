import React from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { Estudio } from "./escenas/Estudio";
import { Cancha } from "./escenas/Cancha";
import { COLOR, DURACION, finDe, INTRO, lineaEn, NOMBRE, OUTRO, TRAMOS } from "./datos/linea";

const FUENTE = "Inter Display, Inter, sans-serif";

const Titulo: React.FC = () => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 18], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.back(2)) });
  const sale = interpolate(f, [INTRO - 10, INTRO], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle, #e3122b 0%, #7a0716 75%)", alignItems: "center", justifyContent: "center", opacity: sale, fontFamily: FUENTE }}>
      {Array.from({ length: 16 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", left: 960, top: 540, width: 1400, height: 60, background: "rgba(255,255,255,0.07)", transformOrigin: "0 50%", rotate: `${i * 22.5 + f * 1.5}deg` }} />
      ))}
      <div style={{ scale: String(s), textAlign: "center", color: "#fff", fontWeight: 900, lineHeight: 0.9, textShadow: "0 10px 0 #1d1420" }}>
        <div style={{ fontSize: 190, rotate: `${f * 6}deg`, display: "inline-block" }}>⚽</div>
        <div style={{ fontSize: 170 }}>LA LIGUILLA</div>
        <div style={{ fontSize: 210, color: "#ffd21f" }}>AL MOMENTO</div>
        <div style={{ fontSize: 46, letterSpacing: 10, marginTop: 30, textShadow: "0 4px 0 #1d1420" }}>NOTICIERO SATÍRICO · CUARTOS DE FINAL</div>
      </div>
    </AbsoluteFill>
  );
};

const Cierre: React.FC = () => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 15], [0.6, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.back(2)) });
  return (
    <AbsoluteFill style={{ background: "#1d1420", alignItems: "center", justifyContent: "center", fontFamily: FUENTE, color: "#fff", textAlign: "center" }}>
      <div style={{ scale: String(s) }}>
        <div style={{ fontSize: 60, fontWeight: 800, letterSpacing: 8, color: "#ffd21f" }}>LA VUELTA</div>
        <div style={{ fontSize: 150, fontWeight: 900, lineHeight: 1 }}>ESTE FIN DE SEMANA</div>
        <div style={{ fontSize: 54, fontWeight: 700, marginTop: 24 }}>Sin tiempos extra. Sin penales. Puros nervios.</div>
      </div>
      <div style={{ position: "absolute", bottom: 50, fontSize: 26, opacity: 0.7, maxWidth: 1500 }}>
        Sátira. Personajes ficticios; los marcadores son los reales de la ida de cuartos del Apertura 2026. Voces sintéticas.
      </div>
    </AbsoluteFill>
  );
};

const Subtitulo: React.FC = () => {
  const f = useCurrentFrame();
  const l = lineaEn(f);
  if (!l) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 36, display: "flex", justifyContent: "center", fontFamily: FUENTE, pointerEvents: "none" }}>
      <div style={{ maxWidth: 1500, background: "rgba(20,14,24,0.86)", borderRadius: 20, padding: "10px 30px 14px", border: `5px solid ${COLOR[l.personaje]}`, textAlign: "center" }}>
        <div style={{ color: COLOR[l.personaje], fontWeight: 900, fontSize: 30, letterSpacing: 2 }}>{NOMBRE[l.personaje].toUpperCase()}</div>
        <div style={{ color: "#fff", fontWeight: 800, fontSize: 42, lineHeight: 1.18 }}>{l.texto}</div>
      </div>
    </div>
  );
};

const CIELOS: Record<string, [string, string]> = {
  toluca: ["#ff9a5a", "#ffd29a"],
  mty: ["#5aa0ff", "#bfe0ff"],
  pachuca: ["#7b5cff", "#ffb3d9"],
  leon: ["#16233f", "#3b4c7a"],
};
const DUELO: Record<string, [string, string]> = {
  toluca: ["DIABLO", "ZORRO"],
  mty: ["RAYADO", "ÁGUILA"],
  pachuca: ["TUZA", "CHIVA"],
  leon: ["LEÓN", "MÁQUINA"],
};

const Escenas: React.FC = () => {
  const f = useCurrentFrame();
  const tramo = TRAMOS.find((t) => f >= t.desde && f < t.hasta);
  if (!tramo) return null;
  const flash = interpolate(f, [tramo.desde, tramo.desde + 6], [0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {tramo.escena === "estudio" ? (
        <Estudio />
      ) : (
        <Cancha partido={tramo.escena} izq={DUELO[tramo.escena][0]} der={DUELO[tramo.escena][1]} desde={tramo.desde} cielo={CIELOS[tramo.escena]} />
      )}
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};

export const Liguilla: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence name="Cortinilla" durationInFrames={INTRO}>
        <Titulo />
      </Sequence>
      <Escenas />
      <Subtitulo />
      <Sequence name="Cierre" from={DURACION - OUTRO}>
        <Cierre />
      </Sequence>

      {/* audio */}
      <Audio name="Jingle" src={staticFile("audio/jingle.wav")} volume={0.55} />
      <Sequence name="Diálogo" from={INTRO}>
        <Audio src={staticFile("voz/dialogo.wav")} />
      </Sequence>
      <Sequence name="Cama" from={INTRO - 10} durationInFrames={DURACION - INTRO - OUTRO + 10}>
        <Audio src={staticFile("audio/cama.wav")} loop volume={0.1} />
      </Sequence>
      {TRAMOS.filter((t) => t.escena !== "estudio").map((t) => (
        <Sequence key={`g${t.desde}`} name={`Grada ${t.escena}`} from={t.desde} durationInFrames={t.hasta - t.desde}>
          <Audio src={staticFile("audio/grada.wav")} loop volume={0.22} />
        </Sequence>
      ))}
      {TRAMOS.slice(1).map((t) => (
        <Sequence key={`w${t.desde}`} name="Whoosh" from={t.desde - 4} durationInFrames={20}>
          <Audio src={staticFile("audio/whoosh.wav")} volume={0.5} />
        </Sequence>
      ))}
      {TRAMOS.filter((t) => t.escena === "pachuca").map((t) => (
        <React.Fragment key="roja">
          <Sequence name="Silbato" from={t.desde} durationInFrames={30}>
            <Audio src={staticFile("audio/silbato.wav")} volume={0.35} />
          </Sequence>
          <Sequence name="Golpe tarjeta" from={t.desde + 20} durationInFrames={20}>
            <Audio src={staticFile("audio/golpe.wav")} volume={0.6} />
          </Sequence>
        </React.Fragment>
      ))}
      <Sequence name="Error robot" from={finDe(15) - 62} durationInFrames={60}>
        <Audio src={staticFile("audio/error.wav")} loop volume={0.3} />
      </Sequence>
      <Sequence name="Ba-dum-tss Atlas" from={finDe(6) + 2} durationInFrames={40}>
        <Audio src={staticFile("audio/badumtss.wav")} volume={0.5} />
      </Sequence>
      <Sequence name="Ba-dum-tss final" from={finDe(16) + 2} durationInFrames={40}>
        <Audio src={staticFile("audio/badumtss.wav")} volume={0.5} />
      </Sequence>
      <Sequence name="Cierre jingle" from={DURACION - OUTRO}>
        <Audio src={staticFile("audio/jingle.wav")} volume={0.45} />
      </Sequence>
    </AbsoluteFill>
  );
};
