import { useEffect, useRef } from 'react';

interface EditableTextProps {
  value: string;
  placeholder?: string;
  className?: string;
  onChange: (text: string) => void;
  onCommit?: (text: string) => void;
  onEditStart?: () => void;
  onEditEnd?: () => void;
}

/**
 * contentEditable field that keeps local DOM state while focused.
 * Avoids dangerouslySetInnerHTML so parent re-renders never wipe typed text.
 */
export default function EditableText({
  value,
  placeholder = '',
  className = '',
  onChange,
  onCommit,
  onEditStart,
  onEditEnd,
}: EditableTextProps) {
  const ref = useRef<HTMLDivElement>(null);
  const focused = useRef(false);
  const committed = useRef(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || focused.current) return;
    if (committed.current !== value) {
      el.textContent = value || '';
      committed.current = value;
    }
  }, [value]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.textContent && value) {
      el.textContent = value;
      committed.current = value;
    } else if (!el.textContent && placeholder) {
      el.textContent = '';
    }
  }, []);

  const displayPlaceholder = !focused.current && !value && placeholder;

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      className={`nodrag nopan outline-none cursor-text ${className} ${displayPlaceholder ? 'empty:before:content-[attr(data-placeholder)] empty:before:text-gray-400/70' : ''}`}
      data-placeholder={placeholder}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onFocus={() => {
        focused.current = true;
        onEditStart?.();
        const el = ref.current;
        if (el && !el.textContent && placeholder) {
          el.textContent = '';
        }
      }}
      onInput={(e) => {
        const text = e.currentTarget.textContent ?? '';
        committed.current = text;
        onChange(text);
      }}
      onBlur={(e) => {
        focused.current = false;
        let text = e.currentTarget.textContent ?? '';
        if (!text.trim() && placeholder) {
          text = '';
          e.currentTarget.textContent = '';
        }
        committed.current = text;
        onChange(text);
        onCommit?.(text);
        onEditEnd?.();
      }}
    />
  );
}
