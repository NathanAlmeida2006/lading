import { useRef } from "react";
import { Faq } from "../components/ui/Faq.jsx";
import { CONTENT } from "../content/content.js";
import { revealLineMask, revealInCascade, useMotion } from "../sensory/index.js";
import { isMotionReduced } from "../sensory/tokens.js";
import { BLOCK, ENVELOPE, GRID_12, MASK, SECTION_GAP } from "../app/ui.js";

/**
 * As perguntas frequentes, em acordeão.
 * @param {object} props - Sem props.
 * @returns {JSX.Element} A seção de perguntas frequentes.
 */
export function Objections() {
  const root = useRef(null);
  useMotion(() => {
    if (isMotionReduced()) return;
    const node = root.current;
    if (!node) return;
    revealLineMask(node.querySelector(".titulo"), { delay: 60 });
    // Revelar o item inteiro preserva a resposta após recolher e reabrir.
    revealInCascade(node.querySelectorAll(".dialog > div"), { interval: 90 });
  }, []);

  return (
    <section id="objecoes" className={BLOCK} ref={root}>
      <div className={`${ENVELOPE} relative z-1 grid ${SECTION_GAP} ${GRID_12}`}>
        <div className="min-w-0 lg:col-[1/span_5] lg:sticky lg:top-12 lg:self-start">
          <h2
            className={`titulo text-bone font-secondary text-h1 uppercase lg:text-display ${MASK}`}
            data-revelar
          >
            {CONTENT.objectionsTitle}
          </h2>
        </div>
        <div className="min-w-0 lg:col-[6/span_7]">
          <Faq items={CONTENT.objections} />
        </div>
      </div>
    </section>
  );
}
