import * as React from 'react';

const MODAL_CONTENT_SELECTOR = '[data-slot="dialog-content"], [data-slot="sheet-content"]';
const OPEN_FLOATING_POPUP_SELECTOR =
  '[data-slot="combobox-content"][data-open], [data-slot="select-content"][data-open]';

/**
 * Prevents Radix Dialog/Sheet Capture-phase Escape dismissal when a nested
 * Base UI Combobox or Select popup is currently open.
 */
export function hasOpenFloatingPopup(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector(OPEN_FLOATING_POPUP_SELECTOR));
}

/**
 * Resolves the nearest enclosing Radix Dialog/Sheet content element so nested
 * Base UI portals mount inside FocusScope and pointer-event boundaries.
 */
export function useModalPortalContainer(enabled = true): {
  probeRef: React.RefObject<HTMLSpanElement | null>;
  container: HTMLElement | undefined;
} {
  const probeRef = React.useRef<HTMLSpanElement | null>(null);
  const [container, setContainer] = React.useState<HTMLElement | undefined>(undefined);

  React.useLayoutEffect(() => {
    if (!enabled) {
      setContainer(undefined);
      return;
    }
    const modalEl = probeRef.current?.closest(MODAL_CONTENT_SELECTOR);
    setContainer(modalEl instanceof HTMLElement ? modalEl : undefined);
  }, [enabled]);

  return { probeRef, container };
}
