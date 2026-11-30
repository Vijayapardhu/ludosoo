import { useWindowDimensions } from "react-native";
import { BASE_H, BASE_W } from "./design";

/**
 * Maps artboard units to device-independent pixels.
 *
 * - `fit: false` (default) scales by width, clamped so tablets do not blow up.
 *   Use for scrollable screens (Home, Login, Profile Setup).
 * - `fit: true` scales to the smaller axis so a fixed, non-scrolling artboard
 *   (Splash, Onboarding) is fully visible and centred.
 */
export function useDesignScale(fit = false) {
  const { width, height } = useWindowDimensions();
  const s = fit
    ? Math.min(width / BASE_W, height / BASE_H)
    : Math.min(width / BASE_W, 1.4);
  return {
    s,
    artW: BASE_W * s,
    artH: BASE_H * s,
    screenW: width,
    screenH: height,
  };
}
