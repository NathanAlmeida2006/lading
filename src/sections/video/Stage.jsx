import { GRAIN } from "../../app/ui.js";
import { DotField } from "../../components/visuals/DotField.jsx";
import { AppTrack, APP_TRACK_URL } from "./AppTrack.jsx";
import { SessionCover } from "./SessionCover.jsx";
import { LithiumLogo, LOGO_URL } from "./LithiumLogo.jsx";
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
import { BEAT_MS, COVERS, STAGES, OBJECTS_3D } from "./timing.js";

export { warmUpFluid } from "../../components/visuals/FluidBackground.jsx";

const logo = new Image();
const track = new Image();

/**
 * Baixa e lê os modelos antes do primeiro corte que os usa.
 * @returns {void}
 */
export function prepareModels() {
  // A logo é a máscara dos quadros de LithiumLogo: decodificada antes do corte, ela já está pronta no primeiro quadro. `logo` a segura na memória.
  logo.src = LOGO_URL;
  logo.decode().catch(() => {});
  // A captura da Trilha fica 1 s na tela: baixada no início da prévia.
  track.src = APP_TRACK_URL;
  track.decode().catch(() => {});
  [...COVERS.map(({ model }) => model), ...OBJECTS_3D].forEach((model) =>
    prepareModel(model).catch(() => {}),
  );
}

/**
 * Os cortes da prévia, carregados quando o visitante chega perto o suficiente para vê-la.
 * @param {object} props
 * @param {number} props.stage - Estágio atual do vídeo (ver STAGES em timing.js).
 * @param {Record<number, number>} props.times - Hora prevista de cada estágio.
 * @param {number} props.origin - Início da rodada (performance.now).
 * @returns {JSX.Element} Os cortes do estágio atual.
 */
export default function Stage({ stage, times, origin }) {
  return (
    <>
      {stage === STAGES.hook && <TakeHook startAt={times[STAGES.hook]} />}
      {stage === STAGES.l3d && <TakeL3D startAt={times[STAGES.l3d]} />}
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
      {stage === STAGES.track && <AppTrack duration={2 * BEAT_MS} startAt={times[STAGES.track]} />}
      {stage === STAGES.bridge && <TakeRecord startAt={times[STAGES.bridge]} />}
      {stage >= STAGES.logo && stage < STAGES.manifesto && (
        <div className="absolute inset-0 z-4 bg-void" aria-hidden="true" />
      )}
      {stage >= STAGES.logo && stage < STAGES.manifesto && (
        <LithiumLogo frame={(stage - STAGES.logo) % 2} restartKey={stage} />
      )}
      {stage === STAGES.manifesto && <TakeManifesto startAt={times[STAGES.manifesto]} />}
      {stage === STAGES.numbers && <TakeNumbers />}
      {stage === STAGES.calendar && <TakeCalendar />}
      {stage === STAGES.arsenal && <TakeArsenal startAt={times[STAGES.arsenal]} />}
      {stage === STAGES.doIt && <TakeDoIt />}
    </>
  );
}
