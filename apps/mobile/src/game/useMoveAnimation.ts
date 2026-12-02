import { useCallback, useEffect, useRef, useState } from "react";

export type TokenOverride = {
  progress: number;
  stepDuration: number;
  stepKind?: MoveStepKind;
};

export type CaptureInput = {
  id: string;
  seat: number;
  fromProgress: number;
};

export type MoveAnimInput = {
  tokenId: string;
  seat: number;
  fromProgress: number;
  toProgress: number;
  captures: CaptureInput[];
  reachedHome: boolean;
};

export type MoveStepKind = "move" | "capture";

type Options = {
  onStep?: (step: number, seat: number, kind: MoveStepKind) => void;
  onCapture?: (capture: CaptureInput) => void;
  onHomeArrival?: () => void;
  onDone?: () => void;
};

const STEP_MS = 120;
const SETTLE_MS = 180;
const CAPTURE_HOLD_MS = 120;
const CAPTURE_RETURN_MIN_MS = 300;
const CAPTURE_RETURN_MAX_MS = 850;
const CAPTURE_RETURN_MS_PER_CELL = 14;

function captureReturnDuration(fromProgress: number): number {
  return Math.min(
    CAPTURE_RETURN_MAX_MS,
    Math.max(
      CAPTURE_RETURN_MIN_MS,
      (fromProgress + 1) * CAPTURE_RETURN_MS_PER_CELL,
    ),
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Drives visual token paths from an engine-validated move. Captured pieces
 * ghost-glide backwards along their route before returning to their yard.
 */
export function useMoveAnimation(options: Options) {
  const [overrides, setOverrides] = useState<Record<string, TokenOverride>>({});
  const [animating, setAnimating] = useState(false);
  const runId = useRef(0);
  const optionRef = useRef(options);
  optionRef.current = options;

  useEffect(
    () => () => {
      runId.current += 1;
    },
    [],
  );

  const patch = useCallback((id: string, value: TokenOverride | null) => {
    setOverrides((prev) => {
      const next = { ...prev };
      if (value) next[id] = value;
      else delete next[id];
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    runId.current += 1;
    setOverrides({});
    setAnimating(false);
  }, []);

  const runMove = useCallback(
    async (input: MoveAnimInput) => {
      const myRun = ++runId.current;
      const still = () => runId.current === myRun;
      setAnimating(true);

      const { tokenId, seat, fromProgress, toProgress } = input;
      patch(tokenId, {
        progress: fromProgress,
        stepDuration: 0,
        stepKind: "move",
      });

      if (fromProgress < 0 && toProgress >= 0) {
        await wait(Math.round(STEP_MS * 0.6));
        if (!still()) return;
        patch(tokenId, {
          progress: 0,
          stepDuration: STEP_MS,
          stepKind: "move",
        });
        optionRef.current.onStep?.(0, seat, "move");
      } else {
        for (let p = fromProgress + 1; p <= toProgress; p++) {
          if (p > fromProgress + 1) {
            await wait(STEP_MS);
            if (!still()) return;
          }
          patch(tokenId, {
            progress: p,
            stepDuration: STEP_MS,
            stepKind: "move",
          });
          optionRef.current.onStep?.(p, seat, "move");
        }
      }

      await wait(SETTLE_MS);
      if (!still()) return;

      for (const capture of input.captures) {
        optionRef.current.onCapture?.(capture);
        patch(capture.id, {
          progress: capture.fromProgress,
          stepDuration: 0,
          stepKind: "capture",
        });
        await wait(CAPTURE_HOLD_MS);
        if (!still()) return;

        const returnDuration = captureReturnDuration(capture.fromProgress);
        patch(capture.id, {
          progress: capture.fromProgress,
          stepDuration: returnDuration,
          stepKind: "capture",
        });
        await wait(returnDuration);
        if (!still()) return;
        patch(capture.id, {
          progress: -1,
          stepDuration: 0,
          stepKind: "move",
        });
      }

      if (input.reachedHome) {
        await wait(120);
        if (!still()) return;
        optionRef.current.onHomeArrival?.();
      }

      optionRef.current.onDone?.();
      patch(tokenId, null);
      input.captures.forEach((capture) => patch(capture.id, null));
      setAnimating(false);
    },
    [patch],
  );

  return { overrides, animating, runMove, clear };
}
