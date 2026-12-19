/* -------------------------------------------------------------------------
   Armazenamento do navegador tolerante: sessionStorage, localStorage e cookies
   ------------------------------------------------------------------------- */

/**
 * Lê um valor JSON de um armazenamento do navegador. Sem valor, ou com falha de leitura ou de decodificação, devolve `null`.
 * @param {"sessionStorage"|"localStorage"} store - Armazenamento lido.
 * @param {string} key - Chave gravada.
 * @returns {unknown} O valor decodificado, ou `null`.
 */
function readValue(store, key) {
  try {
    const raw = window[store].getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Grava um valor como JSON em um armazenamento do navegador. Falha de gravação é engolida: a página segue funcionando.
 * @param {"sessionStorage"|"localStorage"} store - Armazenamento gravado.
 * @param {string} key - Chave a gravar.
 * @param {unknown} value - Valor a gravar, serializado como JSON.
 * @returns {void}
 */
function writeValue(store, key, value) {
  try {
    window[store].setItem(key, JSON.stringify(value));
  } catch {
    /* navegação anônima ou storage bloqueado: a página segue funcionando */
  }
}

/**
 * Lê um valor JSON do sessionStorage. Sem valor, ou com falha de leitura ou de decodificação, devolve `null`.
 * @param {string} key - Chave gravada no sessionStorage.
 * @returns {unknown} O valor decodificado, ou `null`.
 */
export const readSessionValue = (key) => readValue("sessionStorage", key);

/**
 * Grava um valor como JSON no sessionStorage. Falha de gravação é engolida: a página segue funcionando.
 * @param {string} key - Chave do sessionStorage.
 * @param {unknown} value - Valor a gravar, serializado como JSON.
 * @returns {void}
 */
export const writeSessionValue = (key, value) => writeValue("sessionStorage", key, value);

/**
 * Lê um valor JSON do localStorage. Sem valor, ou com falha de leitura ou de decodificação, devolve `null`.
 * @param {string} key - Chave gravada no localStorage.
 * @returns {unknown} O valor decodificado, ou `null`.
 */
export const readLocalValue = (key) => readValue("localStorage", key);

/**
 * Grava um valor como JSON no localStorage. Falha de gravação é engolida: a página segue funcionando.
 * @param {string} key - Chave do localStorage.
 * @param {unknown} value - Valor a gravar, serializado como JSON.
 * @returns {void}
 */
export const writeLocalValue = (key, value) => writeValue("localStorage", key, value);

/**
 * Expira cookies pelo nome, no host e em cada sufixo de domínio dele. O rastreador grava no domínio registrável
 * (`.exemplo.com.br`) e o navegador só apaga com o mesmo `domain`. Sem lista de sufixos públicos: `domain=com.br` é
 * recusado pelo navegador e não faz mal.
 * @param {string[]} names - Nomes dos cookies.
 * @param {boolean} [onlyExisting] - Evita escritas quando não há resíduos antes da inicialização.
 * @returns {void}
 */
export function expireCookies(names, onlyExisting = false) {
  try {
    const existing = onlyExisting
      ? (document.cookie || "").split(";").map((pair) => pair.trim().split("=")[0])
      : null;
    const labels = window.location.hostname.split(".");
    const domains = [undefined, ...labels.slice(0, -1).map((_, i) => labels.slice(i).join("."))];
    for (const name of names) {
      if (existing && !existing.includes(name)) continue;
      for (const domain of domains) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain ? `; domain=${domain}` : ""}`;
      }
    }
  } catch {
    /* cookie bloqueado: não há o que apagar */
  }
}
