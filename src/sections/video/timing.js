/* O roteiro usa o mesmo compasso para todos os cortes. */
export const BEAT_MS = 504.2; // ms entre batidas (119 BPM)
export const INTRO_MS = 2780; // duração dos cartazes e da marca após a retirada do quadro branco
/**
 * Instante, em ms depois do início, da batida n contada a partir do primeiro take 3D.
 * @param {number} n - Número da batida, contado a partir do primeiro take 3D.
 * @returns {number} Milissegundos depois do início.
 */
export const getBeatTime = (n) => INTRO_MS + n * BEAT_MS;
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
 * Os estágios do vídeo, na ordem em que aparecem. Cada capa tem seu próprio estágio.
 */
export const STAGES = {
  hook: 0,
  l3d: 1,
  load: 2,
  cover: 3,
  track: 3 + COVERS.length,
  bridge: 4 + COVERS.length,
  logo: 5 + COVERS.length,
  manifesto: 6 + COVERS.length,
  numbers: 7 + COVERS.length,
  calendar: 8 + COVERS.length,
  arsenal: 9 + COVERS.length,
  doIt: 10 + COVERS.length,
};
/** A abertura começa no instante zero, antes da primeira batida do roteiro. */
export const HOOK_BEAT = -INTRO_MS / BEAT_MS;

/** Modelos do take de abertura, na ordem dos cortes. */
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
export const TRACK_SCROLL_MS = 2 * BEAT_MS;
export const DO_IT_BEAT = 45;

/** @typedef {[beat: number, stage: number, shot?: number]} Cut */
/**
 * Os quadros mantêm a duração original, e os cortes seguintes ocupam o tempo dos quadros removidos.
 * O terceiro campo identifica o quadro dentro de um estágio.
 * @type {Cut[]}
 */
export const TIMELINE = [
  [HOOK_BEAT, STAGES.hook],
  [HOOK_BEAT + 600 / BEAT_MS, STAGES.hook, 1],
  [HOOK_BEAT + 1050 / BEAT_MS, STAGES.hook, 2],
  [0, STAGES.l3d],
  ...OBJECTS_3D.slice(1).map(/** @returns {Cut} */ (_, i) => [2 + i / 2, STAGES.l3d, i + 1]),
  [6, STAGES.load],
  ...COVERS.map(/** @returns {Cut} */ (_, i) => [10 + i, STAGES.cover + i]),
  [16, STAGES.track],
  [18, STAGES.bridge],
  [19, STAGES.logo],
  [20, STAGES.manifesto],
  [24, STAGES.manifesto, 1],
  [28, STAGES.numbers],
  [34, STAGES.calendar],
  [40, STAGES.arsenal],
  [41, STAGES.arsenal, 1],
  [42, STAGES.arsenal, 2],
  [43, STAGES.arsenal, 3],
  [44, STAGES.arsenal, 4],
  [DO_IT_BEAT, STAGES.doIt],
];

/** O último take fica na tela por 5,5 s antes de a prévia recomeçar. */
export const LOOP_MS = getBeatTime(DO_IT_BEAT) + 5500;
