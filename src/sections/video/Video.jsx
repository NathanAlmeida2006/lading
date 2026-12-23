import { useEffect, useRef, useState } from "react";
import { Wordmark } from "../../components/ui/Wordmark.jsx";
import { watchPlayback } from "./playback.js";
import { scheduleLoop } from "./schedule.js";
import { STAGES } from "./timing.js";
import { trackVideoStart } from "../../infra/instrumentation.js";

/**
 * Prévia em loop: o palco só monta quando a área está visível e o movimento é permitido.
 * @returns {JSX.Element} A prévia do aplicativo.
 */
export function Video() {
  const preview = useRef(/** @type {HTMLDivElement|null} */ (null));
  const [stageModule, setStageModule] = useState(
    /** @type {typeof import("./Stage.jsx")|null} */ (null),
  );
  const [frame, setFrame] = useState(
    /** @type {import("./schedule.js").PreviewFrame|null} */ (null),
  );

  useEffect(() => {
    if (!preview.current) return;
    let isActive = false;
    /** @type {(() => void)|undefined} */
    let cancelLoop;
    const stop = () => {
      isActive = false;
      cancelLoop?.();
      cancelLoop = undefined;
    };
    const unwatch = watchPlayback(preview.current, (shouldPlay) => {
      if (!shouldPlay) {
        stop();
        setFrame(null);
        return;
      }

      isActive = true;
      import("./Stage.jsx")
        .then((module) => {
          if (!isActive || cancelLoop) return;
          setStageModule(module);
          module.prepareAssets();
          cancelLoop = scheduleLoop(setFrame);
          trackVideoStart();
        })
        .catch(() => {
          // A marca estática já está visível enquanto o palco não carrega.
        });
    });

    return () => {
      unwatch();
      stop();
    };
  }, []);

  const Stage = stageModule?.default;
  return (
    <section
      id="video"
      aria-label="Vídeo do aplicativo"
      className="relative overflow-clip bg-void text-bone border-t border-line"
    >
      {/* As cenas usam a altura visível da prévia como referência para a tipografia (cqh). */}
      <div
        ref={preview}
        className="relative isolate overflow-clip h-[62.5svh] [container-type:size]"
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-void">
          {(!frame || frame.stage === STAGES.hook) && (
            <div className="absolute inset-0 grid place-items-center text-bone">
              <Wordmark className="block w-[min(60vw,560px)]" isReference />
            </div>
          )}
          {/* O relógio muda a cada volta. Só os próprios takes precisam remontar nos cortes. */}
          {frame && Stage && <Stage {...frame} />}
        </div>
      </div>
    </section>
  );
}
