import React from "react";
import { useCurrentFrame } from "remotion";
import { Personaje } from "../personajes/Personaje";
import { bocaDe, enDialogo, ESPECIE, gestoDe, lineaEn, LINEAS, parpadea } from "../datos/linea";
import { actuacionEn } from "../personajes/actuacion";
import { visemaEn } from "../personajes/labios";

/** Un personaje conectado al doblaje: boca, gesto, parpadeo y rebote al hablar. */
export const Hablante: React.FC<{ quien: string; ancho: number; lagrimas?: boolean; sinCuerpo?: boolean; style?: React.CSSProperties }> = ({
  quien, ancho, lagrimas, sinCuerpo, style,
}) => {
  const f = useCurrentFrame();
  const actual = lineaEn(f);
  const habla = actual?.personaje === quien;
  const visema = habla && actual ? visemaEn(actual.texto, actual.boca, enDialogo(f) - actual.inicioFrame) : "reposo";
  const boca = bocaDe(quien, f);
  return (
    <div style={{ width: ancho, height: ancho * 1.8, translate: `0px ${habla ? -boca * 14 : 0}px`, ...style }}>
      <Personaje
        especie={ESPECIE[quien]}
        boca={boca}
        parpadeo={parpadea(quien, f)}
        gesto={gestoDe(quien, f)}
        habla={habla}
        t={f}
        lagrimas={lagrimas}
        sinCuerpo={sinCuerpo}
        visema={visema}
        actuacion={actuacionEn(quien, LINEAS, enDialogo(f), 30)}
      />
    </div>
  );
};
