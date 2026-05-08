import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FaDownload, FaEllipsisV, FaTrash } from 'react-icons/fa';
import { CHAT_THEME_OPTIONS } from './chatThemeOptions';
import { useFixedBelowAlignment } from '../hooks/useFixedBelowAlignment';

/**
 * Mobile-only menu: export, delete chat, and theme — opens fixed below trigger (downward).
 */
export default function ChatMobileToolbarMenu({
  theme,
  chatTheme,
  onChatThemeChange,
  onExport,
  canExport,
  onDelete,
  canDelete,
  deleteLabel,
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const box = useFixedBelowAlignment(open, triggerRef, { align: 'end', matchTriggerWidth: false });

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

  const sectionClass = `px-2.5 pt-1.5 pb-0.5 text-[9px] font-semibold uppercase tracking-wider ${theme.mutedText}`;
  const itemClass = `w-full flex items-center gap-2 px-2.5 py-2 text-left text-xs min-h-[40px] rounded-lg ${theme.text} ${theme.dropdownHover || 'hover:bg-black/10 dark:hover:bg-white/10'}`;
  const panelClass = `w-max max-w-[calc(100vw-1rem)] rounded-xl border py-1.5 ${theme.inputBg} ${theme.border} ${theme.dropdownShadow || 'shadow-xl'}`;

  const panel =
    open &&
    box &&
    createPortal(
      <div ref={menuRef} className={panelClass} style={box} role="menu">
        <div className={`${sectionClass} px-2.5`}>Chat</div>
        <button
          type="button"
          role="menuitem"
          disabled={!canExport}
          className={`${itemClass} ${!canExport ? 'opacity-40 cursor-not-allowed' : ''}`}
          onClick={() => {
            if (!canExport) return;
            onExport();
            setOpen(false);
          }}
        >
          <FaDownload className="text-sm flex-shrink-0 opacity-80" aria-hidden />
          <span className="font-medium whitespace-nowrap">Export JSON</span>
        </button>
        <button
          type="button"
          role="menuitem"
          disabled={!canDelete}
          className={`${itemClass} ${canDelete ? 'text-red-400' : 'opacity-40 cursor-not-allowed'}`}
          onClick={() => {
            if (!canDelete) return;
            onDelete();
            setOpen(false);
          }}
        >
          <FaTrash className="text-sm flex-shrink-0" aria-hidden />
          <span className="font-medium truncate max-w-[11rem]" title={deleteLabel}>
            {deleteLabel}
          </span>
        </button>

        <div className={`my-1.5 mx-2 border-t ${theme.border}`} />

        <div className={`${sectionClass} px-2.5`}>Theme</div>
        <div className="flex flex-row flex-nowrap items-center justify-center gap-1 px-2 pb-1.5 pt-0.5" role="listbox" aria-label="Theme">
          {CHAT_THEME_OPTIONS.map((opt) => {
            const Icon = opt.Icon;
            const selected = opt.id === chatTheme;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={selected}
                aria-label={opt.label}
                title={opt.label}
                className={`flex items-center justify-center size-10 rounded-lg border shrink-0 transition-colors ${theme.border} ${selected ? 'ring-2 ring-emerald-500/90 ring-offset-1 ring-offset-transparent' : ''} ${theme.dropdownHover || 'hover:bg-black/10 dark:hover:bg-white/10'}`}
                onClick={() => {
                  onChatThemeChange(opt.id);
                  setOpen(false);
                }}
              >
                <Icon className={`text-lg ${opt.iconClass}`} aria-hidden />
              </button>
            );
          })}
        </div>
      </div>,
      document.body
    );

  return (
    <div className="relative inline-block">
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg border ${theme.border} ${theme.inputBg} ${theme.text} hover:opacity-90 transition-opacity`}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Chat options: export, delete, theme"
      >
        <FaEllipsisV className="text-lg" aria-hidden />
      </button>
      {panel}
    </div>
  );
}
