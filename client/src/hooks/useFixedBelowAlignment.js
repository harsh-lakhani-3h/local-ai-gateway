/* Dropdown placement reads layout (getBoundingClientRect); setState in layout effect is intentional. */
/* eslint-disable react-hooks/set-state-in-effect -- sync fixed menu position to trigger */
import { useLayoutEffect, useState } from 'react';

/**
 * Fixed position directly below the trigger, viewport-aligned (opens downward).
 * align 'end' = menu's right edge matches trigger's right edge (LTR).
 */
export function useFixedBelowAlignment(open, triggerRef, { align = 'end', gap = 6, matchTriggerWidth = false } = {}) {
  const [box, setBox] = useState(null);

  useLayoutEffect(() => {
    if (!open) {
      setBox(null);
      return;
    }
    const measure = () => {
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const top = r.bottom + gap;
      const pad = 8;
      const maxH = Math.max(120, window.innerHeight - top - pad);
      const minW = matchTriggerWidth ? Math.min(r.width, window.innerWidth - 2 * pad) : undefined;
      if (align === 'end') {
        setBox({
          position: 'fixed',
          top,
          right: Math.max(pad, window.innerWidth - r.right),
          left: 'auto',
          minWidth: minW,
          maxHeight: maxH,
          overflowY: 'auto',
          zIndex: 100,
        });
      } else {
        setBox({
          position: 'fixed',
          top,
          left: Math.max(pad, r.left),
          right: 'auto',
          minWidth: minW,
          maxHeight: maxH,
          overflowY: 'auto',
          zIndex: 100,
        });
      }
    };
    measure();
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
    };
  }, [open, align, gap, matchTriggerWidth, triggerRef]);

  return box;
}
