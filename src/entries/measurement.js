import { loadTrackers, observeFold, trackLink } from "../infra/instrumentation.js";

loadTrackers();
if (document.readyState === "loading") {
  document.addEventListener("readystatechange", observeFold, { once: true });
} else observeFold();
document.addEventListener("click", trackLink, true);
document.addEventListener("auxclick", trackLink, true);
