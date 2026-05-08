import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaChevronDown, FaCheck } from 'react-icons/fa';
import { CHAT_THEME_OPTIONS } from './chatThemeOptions';
import { useFixedBelowAlignment } from '../hooks/useFixedBelowAlignment';

export default function ChatThemePicker({ value, onChange, theme }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const box = useFixedBelowAlignment(open, triggerRef, { align: 'end', matchTriggerWidth: true });

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (triggerRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('touchstart', onDoc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('touchstart', onDoc);
    };
  }, [open]);

  const current = CHAT_THEME_OPTIONS.find((o) => o.id === value) || CHAT_THEME_OPTIONS[0];
  const CurrentIcon = current.Icon;

  const menu =
    open &&
    box &&
    createPortal(
      <ul
        ref={menuRef}
        role="listbox"
        style={box}
        className={`w-max max-w-[calc(100vw-1rem)] rounded-xl border py-1 ${theme.inputBg} ${theme.border} ${theme.dropdownShadow || 'shadow-xl'}`}
      >
        {CHAT_THEME_OPTIONS.map((opt) => {
          const Icon = opt.Icon;
          const selected = opt.id === value;
          return (
            <li key={opt.id} role="option" aria-selected={selected}>
              <button
                type="button"
                className={`w-full whitespace-nowrap flex items-center gap-3 px-3 py-3 text-left text-sm ${theme.text} ${theme.dropdownHover || 'hover:bg-black/10 dark:hover:bg-white/10'} min-h-[48px]`}
                onClick={() => {
                  onChange(opt.id);
                  setOpen(false);
                }}
              >
                <Icon className={`text-lg flex-shrink-0 ${opt.iconClass}`} />
                <span className="flex-1 font-medium">{opt.label}</span>
                {selected && <FaCheck className="text-emerald-500 flex-shrink-0" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>,
      document.body
    );

  return (
    <div className="relative inline-block">
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 sm:gap-2 min-h-[36px] sm:min-h-[40px] px-2 sm:px-3 py-1.5 rounded-md sm:rounded-lg border ${theme.border} ${theme.inputBg} ${theme.text} hover:opacity-90 transition-opacity w-fit max-w-full justify-between`}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Theme: ${current.label || current.id}`}
      >
        <span className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <CurrentIcon className={`text-base sm:text-lg flex-shrink-0 ${current.iconClass}`} aria-hidden />
          <span className="hidden md:inline text-sm font-medium truncate">{current.label}</span>
        </span>
        <FaChevronDown className={`text-[10px] sm:text-xs opacity-70 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {menu}
    </div>
  );
}
