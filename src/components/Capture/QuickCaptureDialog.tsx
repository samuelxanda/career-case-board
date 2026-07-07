import { useState, useId } from 'react';
import { useBoardStore } from '../../stores/boardStore';
import type { ItemType } from '../../types';
import Modal from '../ui/Modal';

interface QuickCaptureDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function QuickCaptureDialog({ open, onClose }: QuickCaptureDialogProps) {
  const addItem = useBoardStore((s) => s.addItem);
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ItemType>('artifact');
  const [saving, setSaving] = useState(false);
  const urlId = useId();
  const nameId = useId();
  const titleId = useId();
  const typeId = useId();

  const handleSave = async () => {
    setSaving(true);
    try {
      await addItem(type, {
        title: name || title || 'Captured link',
        body: title,
        source: url,
        sources: url ? [{ url, note: 'Quick capture', confidence: 'confirmed' }] : [],
        properties: { name, title, url },
      });
      setUrl('');
      setName('');
      setTitle('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title="Quick Capture" onClose={onClose}>
      <div className="max-w-md space-y-3">
        <div>
          <label htmlFor={urlId} className="text-xs text-cork-gold/70 block mb-1">URL</label>
          <input
            id={urlId}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-3 py-2 rounded bg-cork-dark text-cork-gold border border-cork-gold/40 text-sm min-h-[44px]"
          />
        </div>
        <div>
          <label htmlFor={nameId} className="text-xs text-cork-gold/70 block mb-1">Name</label>
          <input
            id={nameId}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Person or org name"
            className="w-full px-3 py-2 rounded bg-cork-dark text-cork-gold border border-cork-gold/40 text-sm min-h-[44px]"
          />
        </div>
        <div>
          <label htmlFor={titleId} className="text-xs text-cork-gold/70 block mb-1">Title / role</label>
          <input
            id={titleId}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Job title, role, or org"
            className="w-full px-3 py-2 rounded bg-cork-dark text-cork-gold border border-cork-gold/40 text-sm min-h-[44px]"
          />
        </div>
        <div>
          <label htmlFor={typeId} className="text-xs text-cork-gold/70 block mb-1">Type</label>
          <select
            id={typeId}
            value={type}
            onChange={(e) => setType(e.target.value as ItemType)}
            className="w-full px-3 py-2 rounded bg-cork-dark text-cork-gold border border-cork-gold/40 text-sm min-h-[44px]"
          >
            <option value="artifact">Artifact</option>
            <option value="person">Person</option>
            <option value="organization">Organization</option>
          </select>
        </div>
        <div className="flex gap-2 justify-end pt-1">
          <button
            onClick={onClose}
            disabled={saving}
            className="px-3 py-2 text-xs text-cork-gold min-h-[44px] btn-focus disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={() => void handleSave()}
            disabled={saving}
            className="px-3 py-2 text-xs bg-cork-gold text-cork-dark font-bold rounded min-h-[44px] btn-focus disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
