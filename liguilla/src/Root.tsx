import { Composition, Still } from "remotion";
import { TrailerRig, DUR_TRAILER_RIG } from "./trailer/TrailerRig";
import { AntesDespues, TablaBocas, HojaPoses, PruebaEstiloDiez, PruebaMunecos, HojaRig } from "./Laboratorio";
import { Liguilla } from "./Liguilla";
import { DURACION, FPS } from "./datos/linea";
import { ChivasPachucaShort } from "./ep2/Short";
import { DURACION as DURACION_EP2 } from "./ep2/datos";
import { AmericaMonterreyShort } from "./ep3/Short";
import { DURACION as DURACION_EP3 } from "./ep3/datos";
import { CruzAzulLeonShort } from "./ep4/Short";
import { DURACION as DURACION_EP4 } from "./ep4/datos";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="LiguillaAlMomento"
        component={Liguilla}
        durationInFrames={DURACION}
        fps={FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="ChivasPachucaShort"
        component={ChivasPachucaShort}
        durationInFrames={DURACION_EP2}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="AmericaMonterreyShort"
        component={AmericaMonterreyShort}
        durationInFrames={DURACION_EP3}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="CruzAzulLeonShort"
        component={CruzAzulLeonShort}
        durationInFrames={DURACION_EP4}
        fps={30}
        width={1080}
        height={1920}
      />
      <Still id="AntesDespues" component={AntesDespues} width={1920} height={1060} />
      <Composition id="TrailerElDiez" component={TrailerRig} durationInFrames={DUR_TRAILER_RIG} fps={30} width={1080} height={1920} />
      <Still id="HojaRig" component={HojaRig} width={1920} height={2100} />
      <Still id="PruebaMunecos" component={PruebaMunecos} width={1920} height={2160} />
      <Still id="PruebaEstiloDiez" component={PruebaEstiloDiez} width={1920} height={1080} />
      <Still id="HojaPoses" component={HojaPoses} width={1920} height={1080} />
      <Still id="TablaBocas" component={TablaBocas} width={1920} height={1080} />
    </>
  );
};
