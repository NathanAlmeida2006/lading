import { AppScreen } from "./AppScreen.jsx";

export const APP_TRACK_URL = "/images/app-trilha.webp";

// Medidas da captura, em px de CSS a 390 de largura: a altura da imagem e o topo do quarto nó do mapa. Ao regravar a tela, medir de novo.
const HEIGHT = 2000;
const FOURTH_NODE = 1051;

/**
 * A tela Trilha do app Lithium (hipertrofia, sem progresso), gravada do app em execução: a mesma captura que o celular da seção
 * do app mostra. A rolagem é a de AppScreen: do topo até o quarto nó do mapa, em `duration` ms.
 * @param {object} props
 * @param {number} props.duration - Tempo da rolagem, em ms.
 * @param {number} props.startAt - Hora (performance.now) em que o estágio devia entrar.
 * @returns {JSX.Element} A tela Trilha, rolada até o quarto nó do mapa.
 */
// A Trilha rola até o quarto nó do mapa chegar a 300 px do topo e para: o corte seguinte é a ponte (TakeRecord).
export function AppTrack({ duration, startAt }) {
  return (
    <AppScreen
      scope="app-track"
      to={{ target: "[data-alvo]", y: 300 }}
      duration={duration}
      startAt={startAt}
    >
      <div className="relative">
        <img
          src={APP_TRACK_URL}
          alt=""
          width={780}
          height={HEIGHT * 2}
          decoding="sync"
          className="block w-full h-auto"
        />
        <span
          data-alvo=""
          className="absolute"
          style={{ top: `${(FOURTH_NODE / HEIGHT) * 100}%` }}
        />
      </div>
    </AppScreen>
  );
}
