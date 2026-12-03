import { useInput, type Key } from 'ink';
import { useRef } from 'react';

/**
 * Like Ink's useInput, but always calls the newest handler. Ink re-subscribes the handler
 * in an effect, so a key that arrives right after a state change could otherwise run
 * against stale state (for example, before the catalog finished loading).
 */
export function useLatestInput(handler: (input: string, key: Key) => void): void {
  const ref = useRef(handler);
  ref.current = handler;
  useInput((input, key) => ref.current(input, key));
}
