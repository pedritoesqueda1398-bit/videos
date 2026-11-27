import React from "react";

export type Partido = { local: string; visita: string; gl: number; gv: number; cl: string; cv: string };

export const PARTIDOS: Record<string, Partido> = {
  toluca: { local: "TOL", visita: "ATS", gl: 2, gv: 0, cl: "#d81f2a", cv: "#151515" },
  mty: { local: "MTY", visita: "AME", gl: 0, gv: 0, cl: "#0d2a6b", cv: "#e6b800" },
  pachuca: { local: "PAC", visita: "GDL", gl: 2, gv: 1, cl: "#123e8f", cv: "#d0102b" },
  leon: { local: "LEO", visita: "CAZ", gl: 0, gv: 4, cl: "#0f7a3a", cv: "#1a49b8" },
};

export const Marcador: React.FC<{ p: Partido; escala?: number; etiqueta?: string }> = ({ p, escala = 1, etiqueta = "CUARTOS · IDA" }) => (
  <div style={{ scale: String(escala), transformOrigin: "top center", fontFamily: "Inter Display, Inter, sans-serif" }}>
    <div style={{ display: "flex", alignItems: "stretch", borderRadius: 18, overflow: "hidden", border: "6px solid #1d1420", boxShadow: "0 10px 0 rgba(0,0,0,0.25)" }}>
      <div style={{ background: p.cl, color: "#fff", fontWeight: 900, fontSize: 64, padding: "10px 30px" }}>{p.local}</div>
      <div style={{ background: "#fff", color: "#1d1420", fontWeight: 900, fontSize: 72, padding: "4px 30px", letterSpacing: 4 }}>
        {p.gl} - {p.gv}
      </div>
      <div style={{ background: p.cv, color: "#fff", fontWeight: 900, fontSize: 64, padding: "10px 30px" }}>{p.visita}</div>
    </div>
    <div style={{ textAlign: "center", marginTop: 8, color: "#fff", fontWeight: 800, fontSize: 30, letterSpacing: 6, textShadow: "0 3px 0 #1d1420" }}>
      {etiqueta}
    </div>
  </div>
);
