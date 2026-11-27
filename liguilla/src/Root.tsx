import { Composition } from "remotion";
import { Liguilla } from "./Liguilla";
import { DURACION, FPS } from "./datos/linea";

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
    </>
  );
};
