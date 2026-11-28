import React from "react";
import { AbsoluteFill } from "remotion";
import { Personaje, Especie, Gesto } from "./personajes/Personaje";
import { PersonajeV1 } from "./personajes/PersonajeV1";
import type { Visema } from "./personajes/labios";

const F = "Inter Display, Inter, sans-serif";
const CAST: { e: Especie; g: Gesto; giro: number; v: Visema; b: number }[] = [
  { e: "milito", g: "enojado", giro: 0.5, v: "A", b: 1 },
  { e: "mora", g: "presumido", giro: -0.5, v: "O", b: 0.8 },
  { e: "rayado", g: "feliz", giro: 0.5, v: "E", b: 0.9 },
  { e: "tuza", g: "confundido", giro: -0.5, v: "U", b: 0.7 },
  { e: "leon", g: "triste", giro: 0.5, v: "A", b: 0.8 },
  { e: "tren", g: "normal", giro: -0.5, v: "I", b: 0.8 },
];

export const AntesDespues: React.FC = () => (
  <AbsoluteFill style={{ background: "#f1ece2", fontFamily: F }}>
    {["ANTES", "DESPUÉS"].map((t, fila) => (
      <div key={t} style={{ position: "absolute", left: 30, top: 40 + fila * 520, fontSize: 44, fontWeight: 900, color: fila ? "#0f7a3a" : "#9a2a2a", writingMode: "vertical-rl", rotate: "180deg", height: 480, textAlign: "center" }}>{t}</div>
    ))}
    {CAST.map((c, i) => (
      <React.Fragment key={c.e}>
        <div style={{ position: "absolute", left: 110 + i * 300, top: 20, width: 270, height: 486 }}>
          <PersonajeV1 especie={c.e} boca={c.b} parpadeo={false} gesto={c.g} habla t={10} />
        </div>
        <div style={{ position: "absolute", left: 110 + i * 300, top: 545, width: 270, height: 486 }}>
          <Personaje especie={c.e} boca={c.b} parpadeo={false} gesto={c.g} habla t={10} giro={c.giro} visema={c.v} />
        </div>
      </React.Fragment>
    ))}
  </AbsoluteFill>
);

const VISEMAS: Visema[] = ["reposo", "A", "E", "I", "O", "U", "MBP", "FV", "L", "C"];
const SONIDO: Record<Visema, string> = { reposo: "silencio", A: "a", E: "e", I: "i / y", O: "o", U: "u", MBP: "m b p v", FV: "f", L: "l r n d t", C: "s c k g…" };

export const TablaBocas: React.FC = () => (
  <AbsoluteFill style={{ background: "#f1ece2", fontFamily: F }}>
    {VISEMAS.map((v, i) => (
      <div key={v} style={{ position: "absolute", left: 40 + (i % 5) * 372, top: 20 + Math.floor(i / 5) * 530, width: 340, textAlign: "center" }}>
        <div style={{ height: 440, overflow: "hidden" }}>
          <div style={{ width: 340, height: 612, marginTop: -40 }}>
            <Personaje especie="milito" boca={1} parpadeo={false} gesto="normal" habla={false} t={0} giro={0.3} visema={v} sinCuerpo />
          </div>
        </div>
        <div style={{ fontSize: 40, fontWeight: 900, color: "#1d1420" }}>{v}</div>
        <div style={{ fontSize: 26, color: "#555" }}>{SONIDO[v]}</div>
      </div>
    ))}
  </AbsoluteFill>
);

import { POSES, NombrePose } from "./personajes/actuacion";
export const HojaPoses: React.FC = () => {
  const nombres = Object.keys(POSES) as NombrePose[];
  return (
    <AbsoluteFill style={{ background: "#f1ece2", fontFamily: F }}>
      {nombres.map((n, i) => {
        const P = POSES[n] as { izq: any; der: any; hombros?: number; cabeza?: number };
        const giro = i % 2 ? -0.45 : 0.45;
        return (
          <div key={n} style={{ position: "absolute", left: 20 + (i % 7) * 272, top: 10 + Math.floor(i / 7) * 530, width: 250, textAlign: "center" }}>
            <div style={{ width: 250, height: 450 }}>
              <Personaje especie={i % 2 ? "mora" : "milito"} boca={0.5} parpadeo={false} gesto="normal" habla t={0} giro={giro} visema="E"
                actuacion={{ izq: P.izq, der: P.der, hombros: P.hombros ?? 0, cabeza: P.cabeza ?? 0, acento: 0, mirada: 0 }} />
            </div>
            <div style={{ fontSize: 30, fontWeight: 900 }}>{n}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

import { Mascota } from "./estilo/Mascota";
export const PruebaEstiloDiez: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 30%, #2a4fa8 0%, #0b1638 70%)", fontFamily: F }}>
    {[200, 960, 1720].map((x) => (
      <div key={x} style={{ position: "absolute", left: x - 140, top: -40, width: 280, height: 500, background: "linear-gradient(rgba(190,225,255,0.35), transparent)", clipPath: "polygon(40% 0, 60% 0, 100% 100%, 0 100%)" }} />
    ))}
    {(["aguila", "chiva", "conejo"] as const).map((r, i) => (
      <div key={r} style={{ position: "absolute", left: 60 + i * 620, top: 170, width: 520, height: 900 }}>
        <Mascota raza={r} visema={i === 1 ? "A" : i === 2 ? "E" : "O"} boca={0.9} animo={i === 0 ? "feroz" : i === 1 ? "burla" : "normal"} numero={["7", "10", "9"][i]} />
      </div>
    ))}
  </AbsoluteFill>
);

import { Muneco, IdMuneco } from "./estilo/Muneco";
import munecosDatos from "../public/arte/personajes/munecos.json";
export const PruebaMunecos: React.FC = () => {
  const ids: IdMuneco[] = ["conejo", "aguila", "chiva", "diez_chivas", "diez_azul"];
  return (
    <AbsoluteFill style={{ background: "#dfe6f5", fontFamily: F }}>
      {ids.map((id, fila) => {
        const exprs = Object.keys((munecosDatos as any)[id].exprs);
        return [null, ...exprs].map((c, i) => (
          <div key={`${id}${i}`} style={{ position: "absolute", left: 10 + i * (id === "aguila" ? 300 : 270), top: 10 + fila * 430, height: 420, width: id === "aguila" ? 290 : 260, overflow: "hidden" }}>
            <Muneco id={id} alto={id === "aguila" ? 520 : 700} cara={c} style={id === "aguila" ? { marginLeft: -120 } : undefined} />
            <div style={{ position: "absolute", left: 4, top: 4, fontSize: 22, fontWeight: 900, background: "#fff" }}>{c ?? "original"}</div>
          </div>
        ));
      })}
    </AbsoluteFill>
  );
};

import { Rig, IdRig, POSES_RIG, NombrePoseRig } from "./estilo/Rig";
export const HojaRig: React.FC = () => {
  const ids: IdRig[] = ["conejo", "chiva", "aguila", "diez"];
  const poses: NombrePoseRig[] = ["reposo", "punoArriba", "brazosArriba", "jarras", "encoge"];
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #2b55c0, #0a1438)", fontFamily: F }}>
      {ids.map((id, fila) =>
        poses.map((p, i) => (
          <div key={`${id}${p}`} style={{ position: "absolute", left: 30 + i * 380, top: 20 + fila * 520, width: 360, height: 500, display: "flex", justifyContent: "center" }}>
            <Rig id={id} alto={460} pose={{ ...POSES_RIG[p], boca: i % 2 ? 1 : 0, parpadeo: i === 4 }} />
            <div style={{ position: "absolute", bottom: 0, left: 0, fontSize: 24, fontWeight: 900, color: "#ffd21f" }}>{p}</div>
          </div>
        )),
      )}
    </AbsoluteFill>
  );
};
