import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Hablante } from "./Hablante";
import { Marcador, PARTIDOS } from "./Marcador";
import { enDialogo, inicioDe, LINEAS, ultimaLinea } from "../datos/linea";

const TICKER =
  "ÚLTIMA HORA: AFICIÓN DE CRUZ AZUL PIDE QUE NO LE HABLEN HASTA EL DOMINGO  •  ATLAS ENCIENDE VELADORAS  •  " +
  "EN MONTERREY YA VENDEN LADRILLOS AUTOGRAFIADOS  •  EL VAR SIGUE REVISANDO LA JORNADA TRES  •  " +
  "TOLUCA PIDE QUE LE TRAIGAN MÁS GOLES DE HELINHO  •  ";

// Qué muestra la pantalla del estudio según la frase
const PANTALLA: Record<number, string> = { 1: "logo", 2: "toluca", 5: "suspendido", 7: "mty", 10: "roja", 13: "leon", 16: "resumen" };

const Pantalla: React.FC = () => {
  const f = useCurrentFrame();
  const l = ultimaLinea(f);
  const modo = PANTALLA[l?.n ?? 1] ?? "logo";
  const desde = l ? inicioDe(l.n) : 0;
  const entra = interpolate(f, [desde, desde + 10], [0.85, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const contenido = (() => {
    if (modo in PARTIDOS) return <Marcador p={PARTIDOS[modo]} escala={1.05} />;
    if (modo === "suspendido")
      return (
        <div style={{ textAlign: "center", color: "#fff", fontWeight: 900, fontSize: 60, lineHeight: 1.05 }}>
          <div style={{ fontSize: 120 }}>🚩</div>
          ASISTENTE
          <div style={{ background: "#ff3b3b", padding: "4px 20px", marginTop: 10, rotate: "-4deg", border: "5px solid #1d1420" }}>ELIMINADO</div>
        </div>
      );
    if (modo === "roja") {
      const giro = interpolate(f, [desde + 40, desde + 70], [-30, 8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      return (
        <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
          <div style={{ color: "#fff", fontWeight: 900, fontSize: 64, lineHeight: 1.1, textAlign: "right" }}>
            ⚽⚽<br />IDRISSI
          </div>
          <div style={{ width: 150, height: 210, background: "#e3122b", borderRadius: 14, border: "7px solid #1d1420", rotate: `${giro}deg` }} />
        </div>
      );
    }
    if (modo === "resumen")
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {Object.values(PARTIDOS).map((p) => (
            <div key={p.local} style={{ display: "flex", border: "5px solid #1d1420", borderRadius: 12, overflow: "hidden", fontWeight: 900, fontSize: 48, width: 520 }}>
              <div style={{ flex: 1, background: p.cl, color: "#fff", textAlign: "center", padding: "4px 0" }}>{p.local}</div>
              <div style={{ width: 170, background: "#fff", color: "#1d1420", textAlign: "center", padding: "4px 0" }}>{p.gl} - {p.gv}</div>
              <div style={{ flex: 1, background: p.cv, color: "#fff", textAlign: "center", padding: "4px 0" }}>{p.visita}</div>
            </div>
          ))}
        </div>
      );
    return (
      <div style={{ textAlign: "center", color: "#fff", fontWeight: 900, fontSize: 78, lineHeight: 0.95, textShadow: "0 6px 0 #1d1420" }}>
        LA LIGUILLA
        <div style={{ color: "#ffd21f", fontSize: 96 }}>AL MOMENTO</div>
      </div>
    );
  })();
  return (
    <div style={{ position: "absolute", left: 980, top: 120, width: 820, height: 470, background: "linear-gradient(160deg,#16a34a,#065f2b)", borderRadius: 28, border: "10px solid #1d1420", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", boxShadow: "0 0 0 10px #3b4a7a" }}>
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(90deg, rgba(255,255,255,0.06) 0 80px, transparent 80px 160px)" }} />
      <div style={{ scale: String(entra) }}>{contenido}</div>
    </div>
  );
};

const Ticker: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 70, background: "#ffd21f", borderTop: "6px solid #1d1420", display: "flex", alignItems: "center", overflow: "hidden" }}>
      <div style={{ background: "#e3122b", color: "#fff", fontWeight: 900, fontSize: 34, padding: "0 26px", height: "100%", display: "flex", alignItems: "center", zIndex: 2, borderRight: "6px solid #1d1420" }}>
        EN VIVO
      </div>
      <div style={{ whiteSpace: "nowrap", fontWeight: 900, fontSize: 34, color: "#1d1420", translate: `${-((f * 5) % 2400)}px 0px` }}>
        {TICKER + TICKER + TICKER}
      </div>
    </div>
  );
};

export const Estudio: React.FC = () => {
  const f = useCurrentFrame();
  const l = ultimaLinea(f);
  const desde = l ? inicioDe(l.n) : 0;
  // empuje lento de cámara en cada frase, para que nunca haya plano congelado
  const zoom = interpolate(f, [desde, desde + 200], [1, 1.06], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ultima = l?.n === LINEAS.length && enDialogo(f) > LINEAS[LINEAS.length - 1].finFrame - 30;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#1e2a5a", fontFamily: "Inter Display, Inter, sans-serif" }}>
      <div style={{ position: "absolute", inset: 0, scale: String(zoom), transformOrigin: "30% 55%" }}>
        {/* fondo del plató */}
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 30% 40%, #3d58b8 0%, #1e2a5a 65%)" }} />
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} style={{ position: "absolute", left: i * 230 - 60, top: 0, width: 110, height: 1080, background: "rgba(255,255,255,0.05)", rotate: "12deg" }} />
        ))}
        <Pantalla />
        {/* presentadora */}
        <Hablante quien="PRESENTADORA" ancho={470} style={{ position: "absolute", left: 300, top: 150 }} />
        {/* mesa */}
        <div style={{ position: "absolute", left: 120, top: 760, width: 900, height: 260, background: "linear-gradient(#f5f5f5,#c9cfe0)", borderRadius: "30px 30px 0 0", border: "8px solid #1d1420" }}>
          <div style={{ position: "absolute", left: 40, right: 40, top: 40, height: 90, background: "#e3122b", border: "6px solid #1d1420", borderRadius: 14, color: "#fff", fontWeight: 900, fontSize: 44, whiteSpace: "nowrap", display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: 2 }}>
            ⚽ LA LIGUILLA AL MOMENTO
          </div>
        </div>
        {/* papeles en la mesa */}
        <div style={{ position: "absolute", left: 610, top: 728, width: 170, height: 40, background: "#fff", border: "5px solid #1d1420", rotate: ultima ? "-30deg" : "-4deg", translate: ultima ? "60px -80px" : "0px 0px" }} />
      </div>
      <Ticker />
    </div>
  );
};
