import { Model3D } from "./Model3D.jsx";
import { Frame } from "../../components/ui/Frame.jsx";
import { CONTENT } from "../../content/content.js";
import { padTwoDigits, OUTLINED } from "../../app/ui.js";
import { BEAT_MS, OBJECTS_3D } from "./timing.js";

/**
 * Os takes que fecham o vídeo, depois da logo. Cada um é uma camada de tela cheia (z-4), toda em CSS (as animações
 * `tick`, `grow`, `enter-side`, `roulette` e `mark` estão em styles/residual.css) e com o texto do próprio
 * site: o manifesto da dobra, os números do programa, o checklist integrado, o que o Lithium entrega e o fechamento. Nenhum
 * take mostra preço. Sob movimento reduzido nada anima e cada take já mostra o seu estado final.
 */
const PAGE =
  "absolute inset-0 z-4 overflow-clip [--respiro:24px] md:[--respiro:48px] font-secondary font-extrabold uppercase";
const INNER =
  "relative mx-auto flex h-full w-full max-w-[1080px] flex-col justify-center px-(--respiro) [--take-width:calc(min(100cqw,1080px)-2*var(--respiro))]";

const DARK_POSTER =
  "bg-void text-bone bg-[radial-gradient(ellipse_at_left_bottom,var(--surface-2),transparent_72%)]";

/**
 * Uma pancada: a palavra chega grande e assenta, no `delay` ms.
 * @param {number} delay - Atraso da pancada, em ms.
 * @param {string} [extraClass=""] - Classes extras.
 * @returns {{className: string, style: object}} Props do elemento que bate.
 */
const beat = (delay, extraClass = "") => ({
  className: `block motion-safe:animate-tick ${extraClass}`.trim(),
  style: { animationDelay: `${delay}ms` },
});

/**
 * @returns {JSX.Element} O cartaz que liga a Trilha à marca.
 */
export function TakeRecord() {
  const text =
    "text-[length:min(calc(var(--take-width)/4.2),calc(100cqh/4),220px)] leading-[1.04] tracking-[0.01em]";
  return (
    <div className={`${PAGE} bg-accent text-void`} aria-hidden="true">
      <div className={`${INNER} ${text}`}>
        <p {...beat(0)}>Treinou</p>
        <p {...beat(BEAT_MS / 4)}>hoje?</p>
      </div>
    </div>
  );
}

/**
 * O manifesto começa sobre fundo escuro e fecha com "Natural Cresce." em vermelho.
 * @param {object} props
 * @param {number} props.shot - Quadro do manifesto.
 * @returns {JSX.Element} O take do manifesto.
 */
export function TakeManifesto({ shot }) {
  if (shot === 0) {
    return (
      <div className={`${PAGE} ${DARK_POSTER}`} aria-hidden="true">
        <div
          className={`${INNER} text-[length:min(calc(var(--take-width)/3.7),calc(100cqh/5.6),200px)] leading-[1.04] tracking-[0.01em]`}
        >
          <p {...beat(0)}>O feed</p>
          <p {...beat(BEAT_MS / 2)}>esconde</p>
          <p {...beat(BEAT_MS)}>quem usa</p>
          <p className="w-fit text-accent">
            <span {...beat(1.5 * BEAT_MS)}>bomba.</span>
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className={`${PAGE} bg-accent text-void`} aria-hidden="true">
      <div className={INNER}>
        <p className="text-[length:min(calc(var(--take-width)/3.6),calc(100cqh/4),220px)] leading-[1.04] tracking-[0.01em]">
          <span {...beat(0)}>Natural</span>
          <span
            className="block origin-bottom-left motion-safe:animate-grow"
            style={{ animationDelay: `${BEAT_MS}ms` }}
          >
            Cresce.
          </span>
        </p>
        <p
          className="mt-[min(4cqh,var(--spacing)*6)] max-w-[34ch] font-tertiary text-body-lg font-normal normal-case motion-safe:animate-reveal"
          style={{ "--delay": `${3 * BEAT_MS}ms` }}
        >
          {CONTENT.fold.promise.text}
        </p>
      </div>
    </div>
  );
}

/**
 * Uma roleta de número: cada dígito é uma coluna que gira e para no valor, uma a uma (o caça-níquel).
 * @param {object} props
 * @param {number} props.value - Número exibido.
 * @param {number} props.delay - Atraso da rolagem das colunas, em ms.
 * @returns {JSX.Element} Um número em roleta.
 */
function Roulette({ value, delay }) {
  return (
    <span
      className="inline-flex h-[1em] overflow-clip leading-none tabular-nums"
      role="img"
      aria-label={String(value)}
    >
      {[...String(value)].map((digito, i) => {
        const final = (2 + i) * 10 + Number(digito);
        return (
          <span className="block h-[1em] w-[0.47em] overflow-clip text-center" key={i}>
            <span
              className="flex flex-col motion-safe:animate-roulette"
              style={{ "--final": final, animationDelay: `${delay + i * 90}ms` }}
            >
              {Array.from({ length: final + 1 }, (_, k) => (
                <span className="block h-[1em] leading-[1em]" key={k}>
                  {k % 10}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * Take 2, os números do programa: quatro linhas que entram de lados alternados e rolam até o valor.
 * @param {object} props - Sem props.
 * @returns {JSX.Element} O take dos números do programa.
 */
export function TakeNumbers() {
  return (
    <div className={`${PAGE} bg-void text-bone`} aria-hidden="true">
      <div className={`${INNER} !justify-stretch`}>
        {CONTENT.video.numbers.map(({ valor, label, highlight }, i) => (
          <div
            className="flex flex-1 items-center justify-between gap-4 border-t border-line-strong motion-safe:animate-enter-side"
            style={{ "--side": i % 2 ? 1 : -1, animationDelay: `${i * BEAT_MS}ms` }}
            key={label}
          >
            <span
              className={`text-[length:min(calc(100cqh/7),32vw)] leading-none tracking-[0.01em] ${highlight ? "text-accent" : ""}`}
            >
              <Roulette value={valor} delay={i * BEAT_MS + 120} />
            </span>
            <span className="text-right text-[length:min(5cqh,7vw)] leading-none tracking-[0.04em] text-silver">
              {label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const WEEK_DAYS = ["D", "S", "T", "Q", "Q", "S", "S"];
const LEGEND = [
  ["Treino", "var(--crimson)"],
  ["Dieta", "var(--pest)"],
  ["Sono", "var(--vigil)"],
];

/**
 * Take 3, "a disciplina visível": o calendário de um mês (outubro de 2026, que começa numa quinta) se preenchendo em onda,
 * cada dia acendendo no acento e assentando com as três marcas dos protocolos (treino, dieta e sono), como o do app.
 * @param {object} props - Sem props.
 * @returns {JSX.Element} O take do calendário.
 */
export function TakeCalendar() {
  return (
    <div className={`${PAGE} ${DARK_POSTER}`} aria-hidden="true">
      <div className={`${INNER} gap-[min(2cqh,var(--spacing)*4)]`}>
        <p className="font-secondary text-overline tracking-[0.08em] text-silver">
          (disciplina visível)
        </p>
        <h2 className="text-[length:min(calc(var(--take-width)/4.2),calc(100cqh/9),110px)] leading-[1.04] tracking-[0.01em]">
          <span className={`block ${OUTLINED}`}>Disciplina</span>
          <span className="block">visível.</span>
        </h2>
        <div className="w-full max-w-[min(100%,54cqh)]">
          <div className="mb-1 grid grid-cols-7 gap-1 text-center font-tertiary text-caption font-normal text-silver">
            {WEEK_DAYS.map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <ol className="grid grid-cols-7 gap-1" role="list">
            {Array.from({ length: 4 }, (_, i) => (
              <li key={`v${i}`} />
            ))}
            {DAYS.map((day, i) => (
              <li
                className="relative flex aspect-square min-h-0 flex-col justify-between border border-line bg-surface-1 p-px font-tertiary text-[length:min(2.8cqh,var(--text-caption))] leading-none font-normal tabular-nums motion-safe:animate-mark"
                style={{ animationDelay: `${(i + 4) * 57}ms` }}
                key={day}
              >
                <span className="text-silver">{day}</span>
                <span className="flex gap-px">
                  {LEGEND.map(([name, color]) => (
                    <i
                      className="aspect-square w-[min(1.2cqh,25%)]"
                      style={{ background: color }}
                      key={name}
                    />
                  ))}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <p
          className="max-w-[40ch] font-tertiary text-body normal-case font-normal text-silver motion-safe:animate-reveal"
          style={{ "--delay": `${4 * BEAT_MS}ms` }}
        >
          Você bate o olho e marca o que já executou no dia.
        </p>
      </div>
    </div>
  );
}

// Os cartazes do arsenal usam as cores dos protocolos.
const ARSENAL = [
  { label: "Protocolo", lines: ["Hipertrofia"], background: "var(--crimson)", ink: "var(--void)" },
  { label: "Protocolo", lines: ["Dieta"], background: "var(--pest)", ink: "var(--void)" },
  { label: "Protocolo", lines: ["Sono"], background: "var(--vigil)", ink: "var(--void)" },
  {
    label: "Disciplina",
    lines: ["Checklist", "Integrado"],
    background: "var(--crimson)",
    ink: "var(--void)",
  },
  {
    label: "No seu celular",
    lines: ["App", "Exclusivo"],
    background: "var(--void)",
    ink: "var(--bone)",
  },
];

/**
 * O arsenal apresenta um item por cartaz.
 * @param {object} props
 * @param {number} props.shot - Cartaz atual do arsenal.
 * @returns {JSX.Element} O take do arsenal.
 */
export function TakeArsenal({ shot }) {
  const { label, lines, background, ink } = ARSENAL[shot];
  return (
    <div className={PAGE} style={{ background, color: ink }} aria-hidden="true" key={shot}>
      <div className={INNER}>
        <p className="absolute left-(--respiro) top-[min(5cqh,var(--spacing)*6)] font-secondary text-overline tracking-[0.08em] opacity-70">
          ({padTwoDigits(shot + 1)}/{padTwoDigits(ARSENAL.length)})
        </p>
        <p className="mb-2 text-[length:min(4.4cqh,7vw)] leading-none tracking-[0.04em] opacity-75 motion-safe:animate-reveal">
          {label}
        </p>
        <p className="text-[length:min(calc(var(--take-width)/5.2),calc(100cqh/3.5),230px)] leading-[1.04] tracking-[0.01em]">
          {lines.map((line, k) => (
            <span {...beat(k * 70)} key={line}>
              {line}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}

/**
 * Último take: a headline em escala de cartaz antes de voltar à abertura.
 * @returns {JSX.Element} O take de fechamento.
 */
export function TakeDoIt() {
  const [primeira, segunda] = CONTENT.video.closingLines;
  return (
    <div className={`${PAGE} ${DARK_POSTER}`}>
      <Frame entrance="css" />
      <p className="absolute left-(--respiro) top-[min(5cqh,var(--spacing)*6)] font-secondary text-overline tracking-[0.08em] text-silver motion-safe:animate-reveal">
        (o caminho começa aqui)
      </p>
      <p className="absolute bottom-[min(5cqh,var(--spacing)*6)] inset-x-(--respiro) font-secondary text-overline tracking-[0.08em] text-silver motion-safe:animate-reveal [--delay:600ms]">
        ({CONTENT.mechanism.weeks} semanas · treino, dieta e sono · app exclusivo)
      </p>
      <div className={`${INNER} items-start`}>
        <h2 className="text-[length:min(calc(var(--take-width)/3.3),calc(100cqh/3.5),240px)] leading-[1.04] tracking-[0.01em]">
          <span {...beat(0, OUTLINED)}>{primeira}</span>
          <span {...beat(180)}>{segunda}</span>
        </h2>
      </div>
    </div>
  );
}

/**
 * Os cartazes do gancho, um por corte seco: [fundo e tinta, linhas]. Cada linha enche a largura (o corpo sai do tamanho da maior);
 * `*...*` pinta o trecho no acento; `w` é a largura de um caractere, em em (0,5 se omitido; as letras estreitas, como o I, pedem menos).
 * O cartaz vermelho dá lugar à marca antes do primeiro take 3D.
 */
const HOOK = [
  { look: "bg-void text-bone", lines: ["Mais *6*", "meses"] },
  { look: "bg-accent text-void", lines: ["Invisível?"], w: 0.4 },
];
const accent = (line) =>
  line.split("*").map((part, i) =>
    i % 2 ? (
      <span className="text-accent" key={i}>
        {part}
      </span>
    ) : (
      part
    ),
  );

/**
 * O gancho apresenta a pergunta em dois cartazes antes de revelar a marca.
 * @param {object} props
 * @param {number} props.shot - Cartaz atual, ou o quadro reservado para a marca.
 * @returns {JSX.Element|null} O cartaz atual do gancho, ou nada depois do último.
 */
export function TakeHook({ shot }) {
  const card = HOOK[shot];
  if (!card) return null;
  const { look, lines, w = 0.5 } = card;
  const longest = Math.max(1, ...lines.map((line) => line.replaceAll("*", "").length));
  return (
    <div className={`${PAGE} ${look}`} aria-hidden="true" key={shot}>
      <div
        className={`${INNER} text-[length:min(calc(var(--take-width)/(var(--n)*var(--w))),calc(80cqh/(var(--l)*1.2)),300px)] leading-[1.04] tracking-[0.01em]`}
        style={{ "--n": longest, "--w": w, "--l": lines.length || 1 }}
      >
        {lines.map((line, k) => (
          <p {...beat(k * 70)} key={line}>
            {accent(line)}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Os objetos mantêm a orientação do giro entre cortes. */
const spin = (t) => [0, Math.sin(t * 1.55) * 0.62, 0];

/**
 * O L e os objetos em 3D passam pelo mesmo canvas, com um giro contínuo até a marca.
 * @param {object} props
 * @param {number} props.shot - Índice do modelo atual.
 * @param {number} props.startAt - Início do take no relógio da prévia.
 * @returns {JSX.Element} O take do L em 3D.
 */
export function TakeL3D({ shot, startAt }) {
  return (
    <div
      className={`${PAGE} flex items-center justify-center bg-accent [--u:min(1cqh,1.7cqw)]`}
      aria-hidden="true"
    >
      <Model3D
        model={OBJECTS_3D[shot]}
        color="#09090b"
        origin={startAt}
        pose={spin}
        shouldFloat={false}
        className="h-[calc(66*var(--u))] w-[calc(112*var(--u))] max-w-full motion-safe:animate-beat"
      />
    </div>
  );
}

// As anilhas do take da carga, da maior (a de dentro) a menor, e a cor de cada uma.
const PLATES = [
  { h: 92, w: 16, color: "var(--bone)" },
  { h: 80, w: 14, color: "var(--bone)" },
  { h: 66, w: 12, color: "var(--accent)" },
  { h: 52, w: 10, color: "var(--accent)" },
];
// Cada placa e deslocada da anterior pela largura dela mais 3.
const plates = PLATES.map((plate, k) => ({
  ...plate,
  k,
  dx: PLATES.slice(0, k).reduce((sum, previous) => sum + previous.w + 3, 0),
}));

/**
 * Take B (4 batidas), a carga: uma barra de musculação vista de lado recebe uma anilha de cada lado por batida, da maior a menor,
 * cada uma caindo com uma pancada. O nome é o da sessão 05 da trilha do app, "Progressão no piloto automático": é o que a barra
 * mostra (a carga que sobe sozinha).
 * @param {object} props - Sem props.
 * @returns {JSX.Element} O take da carga.
 */
export function TakeLoad() {
  return (
    <div className={`${PAGE} text-bone`} aria-hidden="true">
      <div className={`${INNER} gap-[min(4cqh,var(--spacing)*6)]`}>
        <p className="font-secondary text-overline tracking-[0.08em] text-silver">
          (sessão 05 · hipertrofia)
        </p>
        <h2 className="text-[length:min(calc(var(--take-width)/4.6),calc(100cqh/7),150px)] leading-[1.04] tracking-[0.01em]">
          <span {...beat(0)}>Progressão</span>
          <span {...beat(BEAT_MS, "text-accent")}>no piloto</span>
          <span {...beat(1.5 * BEAT_MS)}>automático</span>
        </h2>
        <svg
          viewBox="0 0 400 100"
          className="w-full max-w-[min(1000px,125cqh)] overflow-visible"
          role="presentation"
        >
          <rect x="6" y="47" width="388" height="6" fill="var(--silver)" />
          <rect x="176" y="43" width="48" height="14" fill="var(--line-strong)" />
          {[-1, 1].map((side) =>
            plates.map(({ h, w, color, k, dx }) => (
              <rect
                className="origin-center [transform-box:fill-box] motion-safe:animate-sign"
                style={{ animationDelay: `${k * BEAT_MS}ms` }}
                x={side < 0 ? 168 - dx - w : 232 + dx}
                y={50 - h / 2}
                width={w}
                height={h}
                fill={color}
                key={`${side}${k}`}
              />
            )),
          )}
        </svg>
      </div>
    </div>
  );
}
