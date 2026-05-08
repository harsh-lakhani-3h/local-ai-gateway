import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaChevronDown } from 'react-icons/fa';
import { useFixedBelowAlignment } from '../hooks/useFixedBelowAlignment';

/**
 * Toolbar-style select: list opens in a fixed layer below the trigger (always downward).
 */
export default function ToolbarPortalSelect({
  value,
  onChange,
  options,
  ariaLabel,
  theme,
  align = 'end',
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const box = useFixedBelowAlignment(open, triggerRef, { align, matchTriggerWidth: true });

  const current = options.find((o) => String(o.value) === String(value)) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (triggerRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('touchstart', close);
    };
  }, [open]);

  const panel = open && box && (
    <ul
      ref={menuRef}
      role="listbox"
      style={box}
      className={`w-max max-w-[min(18rem,calc(100vw-1rem))] rounded-xl border py-1 ${theme.inputBg} ${theme.border} ${theme.dropdownShadow || 'shadow-xl'}`}
    >
      {options.map((opt) => {
        const selected = String(opt.value) === String(value);
        return (
          <li key={String(opt.value)} role="option" aria-selected={selected}>
            <button
              type="button"
              className={`w-full whitespace-nowrap text-left px-3 py-2.5 text-xs sm:text-sm min-h-[40px] ${theme.text} ${theme.dropdownHover || 'hover:bg-black/10 dark:hover:bg-white/10'} ${selected ? 'font-semibold' : ''}`}
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
            >
              {opt.label}
            </button>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center justify-between gap-1.5 text-xs sm:text-sm min-h-[36px] rounded-md border px-2 py-1.5 ${theme.border} ${theme.inputBg} ${theme.text} focus:ring-1 focus:ring-blue-500/50 outline-none w-max max-w-[min(12rem,42vw)] sm:max-w-[16rem] ${className}`}
      >
        <span className="truncate text-left">{current?.label ?? '—'}</span>
        <FaChevronDown className={`text-[10px] opacity-70 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {panel && createPortal(panel, document.body)}
    </>
  );
}
