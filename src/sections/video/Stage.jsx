import { GRAIN } from "../../app/ui.js";
import { Wordmark } from "../../components/ui/Wordmark.jsx";
import { DotField } from "../../components/visuals/DotField.jsx";
import { AppTrack, APP_TRACK_URL } from "./AppTrack.jsx";
import { SessionCover } from "./SessionCover.jsx";
import { prepareModel } from "./Model3D.jsx";
import {
  TakeArsenal,
  TakeCalendar,
  TakeHook,
  TakeLoad,
  TakeDoIt,
  TakeL3D,
  TakeManifesto,
  TakeNumbers,
  TakeRecord,
} from "./Takes.jsx";
import { COVERS, INTRO_MS, OBJECTS_3D, STAGES, TRACK_SCROLL_MS } from "./timing.js";

const track = new Image();

/**
 * Prepara as imagens e os modelos antes do primeiro corte que os usa.
 * @returns {void}
 */
export function prepareAssets() {
  if (!track.src) {
    track.src = APP_TRACK_URL;
    track.decode().catch(() => {});
  }
  new Set([...COVERS.map(({ model }) => model), ...OBJECTS_3D]).forEach((model) =>
    prepareModel(model).catch(() => {}),
  );
}

/**
 * Os cortes da prévia, carregados quando o visitante chega perto o suficiente para vê-la.
 * @param {import("./schedule.js").PreviewFrame} props - Quadro selecionado pelo relógio da prévia.
 * @returns {JSX.Element} Os cortes do estágio atual.
 */
export default function Stage({ stage, shot, startAt, origin }) {
  return (
    <>
      {stage === STAGES.hook && <TakeHook shot={shot} />}
      {stage === STAGES.l3d && <TakeL3D shot={shot} startAt={origin + INTRO_MS} />}
      {/* Um único fundo (preto + malha de pontos) para a carga e as seis capas: ele não remonta nos cortes, só a frente troca. O grão fica aqui, sobre o bg-void, para misturar com ele (overlay) como nas outras seções; na capa, sem fundo próprio, ele clareava o preto.
          Remontar o canvas a cada corte dava um piscar de um quadro e reiniciava a onda. As frentes abaixo são transparentes. */}
      {stage >= STAGES.load && stage < STAGES.track && (
        <div className={`${GRAIN} absolute inset-0 z-4 bg-void`} aria-hidden="true">
          <DotField variant="estelar" />
        </div>
      )}
      {stage === STAGES.load && <TakeLoad />}
      {stage >= STAGES.cover && stage < STAGES.track && (
        <SessionCover {...COVERS[stage - STAGES.cover]} origin={origin} />
      )}
      {stage === STAGES.track && <AppTrack duration={TRACK_SCROLL_MS} startAt={startAt} />}
      {stage === STAGES.bridge && <TakeRecord />}
      {stage === STAGES.logo && (
        <div className="absolute inset-0 z-4 grid place-items-center bg-void text-bone">
          <Wordmark className="block w-[min(78vw,880px)] motion-safe:animate-beat" isReference />
        </div>
      )}
      {stage === STAGES.manifesto && <TakeManifesto shot={shot} />}
      {stage === STAGES.numbers && <TakeNumbers />}
      {stage === STAGES.calendar && <TakeCalendar />}
      {stage === STAGES.arsenal && <TakeArsenal shot={shot} />}
      {stage === STAGES.doIt && <TakeDoIt />}
    </>
  );
}
