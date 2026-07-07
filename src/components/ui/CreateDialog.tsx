import { useState, useEffect, useId } from 'react';
import Modal from './Modal';

interface CreateDialogProps {
  open: boolean;
  title: string;
  placeholder?: string;
  initialValue?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
}

export default function CreateDialog({
  open,
  title,
  placeholder = 'Name...',
  initialValue = '',
  onConfirm,
  onCancel,
}: CreateDialogProps) {
  const [value, setValue] = useState(initialValue);
  const inputId = useId();

  useEffect(() => {
    if (open) setValue(initialValue);
  }, [open, initialValue]);

  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <label htmlFor={inputId} className="text-xs text-cork-gold/70 block mb-1">
        Name
      </label>
      <input
        id={inputId}
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded bg-cork-dark text-cork-gold border border-cork-gold/40 text-sm mb-4 outline-none focus:border-cork-gold min-h-[44px]"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && value.trim()) onConfirm(value.trim());
        }}
      />
      <div className="flex gap-2 justify-end">
        <button
          onClick={onCancel}
          className="px-3 py-2 text-xs rounded bg-cork-dark text-cork-gold border border-cork-gold/30 min-h-[44px] min-w-[44px] btn-focus"
        >
          Cancel
        </button>
        <button
          onClick={() => value.trim() && onConfirm(value.trim())}
          className="px-3 py-2 text-xs rounded bg-cork-gold text-cork-dark font-bold min-h-[44px] min-w-[44px] btn-focus"
        >
          Save
        </button>
      </div>
    </Modal>
  );
}
