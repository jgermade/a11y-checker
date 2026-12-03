import type { RefObject } from 'preact';
import { useEffect } from 'preact/hooks';

/**
 * Closes an open `<details>` dropdown on a pointer press outside it, or with Escape
 * (focus goes back to its summary). Nested dropdowns stay open while used, because
 * their clicks are inside the outer one too; Escape closes the innermost first.
 */
export function useDismiss(ref: RefObject<HTMLDetailsElement | null>): void {
  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      const details = ref.current;
      if (details?.open && !details.contains(event.target as Node)) details.open = false;
    };
    const onKey = (event: KeyboardEvent) => {
      const details = ref.current;
      // Already handled by a dropdown inside this one, or not for us.
      if (event.key !== 'Escape' || event.defaultPrevented || !details?.open) return;
      // An open dropdown inside this one closes first.
      if (details.querySelector('details[open]')) return;
      details.open = false;
      details.querySelector('summary')?.focus();
      event.preventDefault();
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref]);
}
