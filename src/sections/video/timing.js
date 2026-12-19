/* O roteiro preserva as batidas originais para manter os cortes sincronizados. */
export const BEAT_MS = 504.2; // ms entre batidas (119 BPM)
export const INTRO_MS = 3230; // duração da abertura, antes do primeiro take 3D
/**
 * Instante, em ms depois do início, da batida n contada a partir do primeiro take 3D.
 * @param {number} n - Número da batida, contado a partir do primeiro take 3D.
 * @returns {number} Milissegundos depois do início.
 */
export const getBeatTime = (n) => INTRO_MS + n * BEAT_MS;
/**
 * Quanto falta (ms) para `ms` depois de `startAt` (a hora em que o estágio devia entrar): os takes trocam de quadro por aqui, e não `ms` depois de montarem, que atrasaria tudo o que o React demorou para montar.
 * @param {number|undefined} startAt - Hora (performance.now) em que o estágio devia entrar.
 * @param {number} ms - Tempo depois de startAt, em ms.
 * @returns {number} Milissegundos que faltam, nunca negativos.
 */
export const getDelay = (startAt, ms) =>
  Math.max(0, (startAt ?? performance.now()) + ms - performance.now());
const SESSION = ["Sua primeira", "vitória"];
const RED = { accent: "var(--crimson)", color: "#d2202c", onAccent: "var(--bone-pure)" };
// As capas, todas em corte seco (sem transição nem animação) e estáticas: só o objeto 3D muda (e flutua livre, num giro só que segue de uma para a outra, `origin`). As três primeiras são a
// capa da primeira sessão de cada trilha do app Lithium (`readings` é o número de leituras da sessão 01 no catálogo do app); as três
// seguintes são o painel com que abrem as abas da EU (Semana, Corpo e Social Vibe), sem botão nem números e sem os menus do app.
export const COVERS = [
  { kicker: "Hipertrofia · sessão 01", lines: SESSION, model: "dumbbell", ...RED, readings: 6 },
  {
    kicker: "Dieta básica · sessão 01",
    lines: SESSION,
    model: "apple",
    accent: "var(--pest)",
    color: "#12a150",
    onAccent: "var(--void)",
    readings: 6,
  },
  {
    kicker: "Cuidado com o sono · sessão 01",
    lines: SESSION,
    model: "half-moon",
    accent: "var(--vigil)",
    color: "#8b5cf6",
    onAccent: "var(--void)",
    readings: 6,
  },
  { kicker: "semana", lines: ["Semana"], model: "medal", ...RED, hasAction: false },
  { kicker: "corpo", lines: ["Corpo"], model: "profile", ...RED, hasAction: false },
  { kicker: "social vibe", lines: ["Social", "Vibe"], model: "bolt", ...RED, hasAction: false },
];

/**
 * Os estágios do vídeo, na ordem: o L em 3D, a carga, as capas, a Trilha, a ponte (TakeRecord), os quatro quadros
 * da logo e os takes finais.
 */
export const STAGES = {
  hook: 0,
  l3d: 1,
  load: 2,
  cover: 3,
  track: 3 + COVERS.length,
  bridge: 4 + COVERS.length,
  logo: 5 + COVERS.length,
  manifesto: 9 + COVERS.length,
  numbers: 10 + COVERS.length,
  calendar: 11 + COVERS.length,
  arsenal: 12 + COVERS.length,
  doIt: 13 + COVERS.length,
};
/** A abertura começa no instante zero, antes da primeira batida do roteiro. */
export const HOOK_BEAT = -INTRO_MS / BEAT_MS;

/** Pares [batida, estágio]; cada take conserva a duração dos cortes originais. */
export const DO_IT_BEAT = 50; // o último take ("Apenas faça.") entra na batida 50
export const TIMELINE = [
  [HOOK_BEAT, STAGES.hook],
  [0, STAGES.l3d],
  [6, STAGES.load],
  ...COVERS.map((_, i) => [10 + i, STAGES.cover + i]),
  [16, STAGES.track],
  [18, STAGES.bridge],
  [20, STAGES.logo],
  [21, STAGES.logo + 1],
  [22, STAGES.logo + 2],
  [23, STAGES.logo + 3],
  [24, STAGES.manifesto],
  [32, STAGES.numbers],
  [38, STAGES.calendar],
  [44, STAGES.arsenal],
  [DO_IT_BEAT, STAGES.doIt],
];
/** Os objetos 3D do app, na ordem em que o take do L 3D os passa, e o `prepareModel` deles (Stage.jsx baixa tudo no clique). */
export const OBJECTS_3D = [
  "letter-l",
  "bolt",
  "gear",
  "sword",
  "medal",
  "clock",
  "profile",
  "cross",
  "lithium",
];

/** O último take fica na tela por 5,5 s antes de a prévia recomeçar. */
export const LOOP_MS = getBeatTime(DO_IT_BEAT) + 5500;
