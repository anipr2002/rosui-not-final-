// lib/3d/useThrottledInvalidate.ts
// Hook for throttled 3D canvas invalidation to control render rate

import { useRef, useCallback } from "react";
import { useThree } from "@react-three/fiber";

/**
 * Returns a throttled invalidate function that limits render calls.
 * This is used with frameloop="never" to control exactly when the 3D canvas re-renders.
 *
 * @param throttleMs Minimum milliseconds between invalidate calls (default: 33ms = ~30fps)
 * @returns Throttled invalidate function
 */
export function useThrottledInvalidate(throttleMs: number = 33) {
  const { invalidate } = useThree();
  const lastInvalidateRef = useRef(0);

  const throttledInvalidate = useCallback(() => {
    const now = performance.now();
    if (now - lastInvalidateRef.current >= throttleMs) {
      lastInvalidateRef.current = now;
      invalidate();
    }
  }, [invalidate, throttleMs]);

  return throttledInvalidate;
}

/**
 * Immediately invalidates once and then uses throttled invalidation.
 * Useful for initial renders and configuration changes.
 */
export function useForceInvalidate() {
  const { invalidate } = useThree();
  return invalidate;
}
