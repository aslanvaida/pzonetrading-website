import { useSyncExternalStore } from 'react';

/**
 * Whether the opening sequence has finished. Heavy, below-the-fold work (the
 * three.js chunk and its WebGL stages) waits for it, so the intro has the main
 * thread to itself. Once open, the gate stays open: replaying the intro does not
 * tear down stages that are already built.
 */
let open = false;
const listeners = new Set<() => void>();

export function openIntroGate() {
  if (open) return;
  open = true;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useIntroSettled() {
  return useSyncExternalStore(subscribe, () => open, () => open);
}
