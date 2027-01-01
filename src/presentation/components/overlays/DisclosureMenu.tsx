import { useState, useId, useRef, useEffect } from 'react';
import type { ReactNode } from 'react';

export function DisclosureMenu({
  label,
  trigger,
  children,
  current = false,
}: {
  label: string;
  trigger: ReactNode;
  children: ReactNode;
  current?: boolean;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  return (
    <div
      ref={root}
      className="ui-disclosure"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        className={current ? 'more current' : 'more'}
        aria-controls={id}
        aria-label={label}
        title={label}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {trigger}
      </button>
      <div
        className="ui-menu"
        id={id}
        hidden={!open}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a,button')) setOpen(false);
        }}
      >
        {children}
      </div>
    </div>
  );
}
