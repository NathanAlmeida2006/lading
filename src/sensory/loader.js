let loading;
let approaching;

// Uma só espera para todas as seções. O clique no CTA pode antecipar o carregamento.
function waitForSection() {
  return new Promise((resolve) => {
    const targets = document.querySelectorAll("[data-revelar]");
    if (!targets.length) return resolve();
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          resolve();
        }
      },
      { rootMargin: "160px 0px" },
    );
    targets.forEach((target) => observer.observe(target));
  });
}

/**
 * Carrega o chunk de coreografias uma vez; chamadas seguintes reaproveitam a mesma promessa.
 * @param {boolean} [isImmediate] - O pulso de clique não espera a rolagem.
 * @returns {Promise<object>} Módulo com as coreografias.
 * @throws {Error} Quando o chunk não carrega (o erro é registrado uma vez, aqui).
 */
export async function loadChoreographies(isImmediate = false) {
  if (!loading && !isImmediate) await (approaching ??= waitForSection());
  if (!loading) {
    loading = import("./choreographies.js").catch((error) => {
      loading = undefined;
      // Diagnóstico da tentativa: um só, aqui. Os consumidores que esperam esta mesma promessa
      // recebem a rejeição e só liberam a leitura (index.js), sem repetir o registro.
      console.error("Choreography load failed, continuing without motion.", error);
      throw error;
    });
  }
  return loading;
}
