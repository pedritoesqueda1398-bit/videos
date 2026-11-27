import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Hablante } from "./Hablante";
import { Marcador, PARTIDOS } from "./Marcador";
import { finDe, inicioDe, lineaEn, ultimaLinea } from "../datos/linea";

type Props = { partido: "toluca" | "mty" | "pachuca" | "leon"; izq: string; der: string; desde: number; cielo: [string, string] };

const Grada: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 230, height: 360, background: "linear-gradient(#2a2f45,#3b4160)", overflow: "hidden" }}>
    {Array.from({ length: 5 }).map((_, fila) =>
      Array.from({ length: 34 }).map((_, i) => {
        const c = ["#e3122b", "#ffd21f", "#1a49b8", "#ffffff", "#16a34a", "#ff8a2c"][(i * 7 + fila * 3) % 6];
        const salto = Math.max(0, Math.sin((t + i * 9 + fila * 13) / 7)) * 10;
        return (
          <div key={`${fila}-${i}`} style={{ position: "absolute", left: i * 58 + (fila % 2) * 29 - 10, top: 30 + fila * 64 - salto, width: 40, height: 40, borderRadius: "50%", background: c, border: "4px solid #1d1420" }} />
        );
      }),
    )}
  </div>
);

const Ladrillos: React.FC<{ alto: number }> = ({ alto }) => (
  <div style={{ position: "absolute", left: 120, bottom: 300, width: 700, height: alto, overflow: "hidden" }}>
    {Array.from({ length: 8 }).map((_, fila) =>
      Array.from({ length: 9 }).map((_, i) => (
        <div key={`${fila}-${i}`} style={{ position: "absolute", left: i * 84 - (fila % 2) * 42, bottom: fila * 44, width: 80, height: 40, background: "#b5462e", border: "4px solid #1d1420", borderRadius: 4 }} />
      )),
    )}
  </div>
);

const Confeti: React.FC<{ t: number }> = ({ t }) => (
  <>
    {Array.from({ length: 60 }).map((_, i) => (
      <div key={i} style={{ position: "absolute", left: (i * 137) % 1920, top: -40 + ((t * (6 + (i % 5)) + i * 50) % 1200), width: 22, height: 12, background: ["#ff3b3b", "#ffd21f", "#3ddc7a", "#5aa0ff"][i % 4], rotate: `${t * 9 + i * 40}deg` }} />
    ))}
  </>
);

export const Cancha: React.FC<Props> = ({ partido, izq, der, desde, cielo }) => {
  const f = useCurrentFrame();
  const l = lineaEn(f) ?? ultimaLinea(f);
  const habla = l?.personaje;
  // la cámara se acerca y se desliza hacia quien habla
  const objetivo = habla === izq ? -170 : habla === der ? 170 : 0;
  const inicioLinea = l ? inicioDe(l.n) : desde;
  const prev = habla === izq ? 170 : -170;
  const x = interpolate(f, [inicioLinea - 6, inicioLinea + 14], [f < desde + 8 ? 0 : prev * 0.4, objetivo], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.45, 0, 0.2, 1),
  });
  const zoom = interpolate(f, [inicioLinea, inicioLinea + 150], [1.08, 1.16], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // gags
  const n = l?.n ?? 0;
  const muro = n === 8 ? interpolate(f, [finDe(8) - 55, finDe(8) - 25], [0, 360], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(1.6)) }) : 0;
  const telenovela = n === 11 && f > finDe(11) - 60;
  const error = n === 15 && f > finDe(15) - 62;
  const sacudida = error ? Math.sin(f * 2.7) * 14 : 0;
  const caeRoja = partido === "pachuca" ? interpolate(f, [desde + 4, desde + 22], [-700, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.bounce) }) : 0;
  const confeti = n === 6;
  const llamas = habla === "DIABLO";

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: cielo[0], fontFamily: "Inter Display, Inter, sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, scale: String(zoom), translate: `${-x + sacudida}px ${sacudida * 0.5}px` }}>
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${cielo[0]}, ${cielo[1]})` }} />
        {/* reflectores */}
        {[260, 1660].map((lx) => (
          <div key={lx} style={{ position: "absolute", left: lx, top: 40, width: 120, height: 70, background: "#fff7c2", border: "6px solid #1d1420", borderRadius: 10, boxShadow: "0 0 80px 30px rgba(255,247,194,0.55)" }} />
        ))}
        <Grada t={f} />
        {/* cancha */}
        <div style={{ position: "absolute", left: -200, right: -200, top: 560, bottom: 0, background: "repeating-linear-gradient(90deg,#2fa94e 0 160px,#27964400 160px 320px), #28994a", borderTop: "8px solid #1d1420" }} />
        <div style={{ position: "absolute", left: 960 - 200, top: 640, width: 400, height: 140, border: "7px solid rgba(255,255,255,0.85)", borderRadius: "50%" }} />
        {muro > 0 && <Ladrillos alto={muro} />}
        {llamas &&
          Array.from({ length: 7 }).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: 400 + i * 70, top: 330 - Math.abs(Math.sin(f / 4 + i)) * 60, width: 70, height: 160, background: "radial-gradient(circle at 50% 70%, #ffd21f, #ff5a1f 55%, transparent 70%)", borderRadius: "50% 50% 40% 40%" }} />
          ))}
        <Hablante quien={izq} ancho={400} lagrimas={izq === "LEÓN" && habla === "LEÓN"} style={{ position: "absolute", left: 400, top: 150 }} />
        <Hablante quien={der} ancho={400} lagrimas={der === "LEÓN" && habla === "LEÓN"} style={{ position: "absolute", left: 1120, top: 150 }} />
        {partido === "pachuca" && (
          <div style={{ position: "absolute", left: 885, top: 250 + caeRoja, width: 150, height: 215, background: "#e3122b", border: "9px solid #1d1420", borderRadius: 18, rotate: "8deg", boxShadow: "0 14px 0 rgba(0,0,0,0.25)" }} />
        )}
      </div>
      {/* marcador fijo arriba */}
      <div style={{ position: "absolute", top: 34, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Marcador p={PARTIDOS[partido]} escala={0.9} />
      </div>
      {telenovela && (
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle, transparent 35%, rgba(255,60,150,0.55) 80%)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
          <div style={{ marginBottom: 190, fontFamily: "DejaVu Serif, serif", fontStyle: "italic", fontWeight: 700, fontSize: 92, color: "#fff", textShadow: "0 0 30px #ff3c96, 0 5px 0 #1d1420" }}>
            «Amor en la Bella Airosa»
          </div>
        </div>
      )}
      {error && (
        <div style={{ position: "absolute", inset: 0, background: Math.floor(f / 3) % 2 ? "rgba(255,0,0,0.25)" : "rgba(0,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: "DejaVu Sans Mono, monospace", fontWeight: 700, fontSize: 130, color: "#fff", background: "#c40000", padding: "10px 40px", border: "8px solid #1d1420", translate: `${Math.sin(f * 5) * 10}px 0px`, marginTop: -420 }}>
            ERROR 404: VENTAJA
          </div>
        </div>
      )}
      {confeti && <Confeti t={f - (l ? inicioDe(l.n) : 0)} />}
    </div>
  );
};
