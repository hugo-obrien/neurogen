/** Browser facts used to decide whether the game runs on a mobile device. */
export interface DeviceEnvironment {
  userAgent: string;
  maxTouchPoints: number;
  /** True when the primary pointer is coarse (touch); desktops with touchscreens usually report `false`. */
  coarsePointer: boolean;
}

const MOBILE_USER_AGENT =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Windows Phone/i;

/**
 * Treats phones/tablets as mobile: either the user agent is a known mobile one,
 * or the device has a coarse (touch) pointer with touch points (covers iPadOS
 * "Macintosh" user agents and tablets with desktop-like UAs).
 */
export function isMobileDevice(env: DeviceEnvironment): boolean {
  if (MOBILE_USER_AGENT.test(env.userAgent)) return true;
  return env.coarsePointer && env.maxTouchPoints > 0;
}

/** Reads the current browser environment; called once when the game scene starts. */
export function detectMobileDevice(): boolean {
  return isMobileDevice({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    coarsePointer: window.matchMedia('(pointer: coarse)').matches,
  });
}
