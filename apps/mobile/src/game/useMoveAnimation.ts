import { useCallback, useEffect, useRef, useState } from "react";

export type TokenOverride = { progress: number; stepDuration: number };

export type CaptureInput = { id: string; fromProgress: number };

export type MoveAnimInput = {
  tokenId: string;
  fromProgress: number;
  toProgress: number;
  captures: CaptureInput[];
  reachedHome: boolean;
};

type Options = {
  onStep?: (step: number) => void;
  onCapture?: (capture: CaptureInput) => void;
  onHomeArrival?: () => void;
  onDone?: () => void;
};

const STEP_MS = 118;
const SETTLE_MS = 200;
const CAPTURE_HOLD_MS = 160;
const CAPTURE_FLIGHT_MS = 420;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Drives the visual token animation. The authoritative engine state has
 * already been updated when this runs; overrides only move the *pictures*
 * step by step so no rule is re-implemented here.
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

      const { tokenId, fromProgress, toProgress } = input;

      // hold the mover at its origin while the engine state is already ahead
      patch(tokenId, { progress: fromProgress, stepDuration: 0 });

      for (let p = fromProgress + 1; p <= toProgress; p++) {
        await wait(STEP_MS);
        if (!still()) return;
        patch(tokenId, { progress: p, stepDuration: STEP_MS });
        optionRef.current.onStep?.(p);
      }

      await wait(SETTLE_MS);
      if (!still()) return;
      patch(tokenId, null);

      if (input.captures.length > 0) {
        for (const capture of input.captures) {
          patch(capture.id, {
            progress: capture.fromProgress,
            stepDuration: 0,
          });
        }
        await wait(CAPTURE_HOLD_MS);
        if (!still()) return;
        input.captures.forEach((capture) => {
          optionRef.current.onCapture?.(capture);
          patch(capture.id, { progress: -1, stepDuration: CAPTURE_FLIGHT_MS });
        });
        await wait(CAPTURE_FLIGHT_MS + 80);
        if (!still()) return;
        input.captures.forEach((capture) => patch(capture.id, null));
      }

      if (input.reachedHome) {
        await wait(120);
        if (!still()) return;
        optionRef.current.onHomeArrival?.();
      }

      setAnimating(false);
      optionRef.current.onDone?.();
    },
    [patch],
  );

  return { overrides, animating, runMove, clear };
}
