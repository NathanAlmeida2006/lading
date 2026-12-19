import { useEffect, useRef, useState } from "react";
import { Wordmark } from "../../components/ui/Wordmark.jsx";
import { watchPlayback } from "./playback.js";
import { scheduleLoop } from "./schedule.js";
import { STAGES } from "./timing.js";
import { BLOCK } from "../../app/ui.js";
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
    /** @type {ReturnType<typeof setTimeout>|undefined} */
    let warmUpTimer;
    const stop = () => {
      isActive = false;
      cancelLoop?.();
      cancelLoop = undefined;
      clearTimeout(warmUpTimer);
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
          module.prepareModels();
          cancelLoop = scheduleLoop(setFrame);
          warmUpTimer = setTimeout(module.warmUpFluid, 800);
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
      className={`${BLOCK} flex flex-col items-center [--k:0.8] md:[--k:0.7]`}
    >
      <div
        ref={preview}
        className="relative isolate overflow-clip rounded-card border border-line w-[calc(100vw*var(--k))] h-[calc(100svh*var(--k))]"
        aria-hidden="true"
      >
        <div className="absolute left-0 top-0 w-screen h-svh origin-top-left scale-(--k) bg-void">
          {(!frame || frame.stage === STAGES.hook) && (
            <div
              className={`absolute inset-0 grid place-items-center ${frame ? "bg-accent text-void" : "text-bone"}`}
            >
              <Wordmark className="block w-[min(60vw,560px)]" isReference />
            </div>
          )}
          {frame && Stage && <Stage {...frame} />}
        </div>
      </div>
    </section>
  );
}
