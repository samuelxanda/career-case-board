import { memo, useCallback, useRef } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import EditableText from '../../ui/EditableText';
import { NodePin, NodeShell } from '../../ui/NodeChrome';
import { useUiStore } from '../../../stores/uiStore';
import { schedulePersist } from '../../../lib/persistQueue';
import { useBoardItem } from '../../../hooks/useBoardItem';
import { useNodeActions } from '../../../hooks/useNodeActions';
import { useNodeVisualState } from '../../../hooks/useNodeVisualState';
import { usePhotoSrc } from '../../../hooks/usePhotoSrc';

export type PhotoCardData = { itemId: string };
export type PhotoCardType = Node<PhotoCardData, 'photo'>;

function PhotoCardNode({ id, data, selected }: NodeProps<PhotoCardType>) {
  const itemId = data.itemId ?? id;
  const item = useBoardItem(itemId);
  const imgSrc = usePhotoSrc(item);
  const { isArmed, isConnectTarget, dimmed } = useNodeVisualState(itemId);
  const armedPinId = useUiStore((s) => s.armedPinId);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const setItemEditing = useUiStore((s) => s.setItemEditing);
  const { updateItem, onPinClick, onDelete, uploadItemPhoto, userId } = useNodeActions(itemId);

  const handleName = useCallback(
    (text: string) => {
      updateItem(itemId, { name: text });
      schedulePersist(itemId);
    },
    [itemId, updateItem]
  );

  const handleRole = useCallback(
    (text: string) => {
      updateItem(itemId, { role: text });
      schedulePersist(itemId);
    },
    [itemId, updateItem]
  );

  const handleCommit = useCallback(() => schedulePersist(itemId), [itemId]);

  const handleSlotClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    fileRef.current?.click();
  }, []);

  const handleFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const bitmap = await createImageBitmap(file);
        const maxW = 280;
        const scale = Math.min(1, maxW / bitmap.width);
        const w = bitmap.width * scale;
        const h = bitmap.height * scale;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h);
        bitmap.close();

        const blob = await new Promise<Blob | null>((resolve) => {
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.82);
        });
        if (!blob) return;

        if (previewRef.current) URL.revokeObjectURL(previewRef.current);
        const preview = URL.createObjectURL(blob);
        previewRef.current = preview;
        updateItem(itemId, { img: preview });

        if (userId) {
          await uploadItemPhoto(itemId, blob, userId);
          if (previewRef.current) {
            URL.revokeObjectURL(previewRef.current);
            previewRef.current = null;
          }
        }
      } catch (err) {
        console.error('photo upload failed', err);
      }
      e.target.value = '';
    },
    [itemId, updateItem, uploadItemPhoto, userId]
  );

  if (!item) return null;

  const altText = item.name?.trim() || 'Photo evidence';

  return (
    <NodeShell
      dimmed={dimmed}
      selected={selected}
      connecting={armedPinId !== null}
      onDelete={onDelete}
      pin={
        <NodePin
          isArmed={isArmed}
          isConnectTarget={isConnectTarget}
          onClick={onPinClick}
        />
      }
    >
      <div className="bg-white w-[220px] shadow-[0_8px_16px_rgba(0,0,0,0.4)] select-none">
        <button
          type="button"
          aria-label="Upload photo"
          className="w-full h-[170px] bg-cork-photo-bg flex items-center justify-center overflow-hidden cursor-pointer border-none p-0 btn-focus"
          onClick={handleSlotClick}
        >
          {imgSrc ? (
            <img src={imgSrc} alt={altText} className="w-full h-full object-cover pointer-events-none" />
          ) : (
            <svg width="60" height="60" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="8" r="4" stroke="#ddd" strokeWidth="1.4" />
              <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" stroke="#ddd" strokeWidth="1.4" />
            </svg>
          )}
        </button>

        <EditableText
          value={item.name ?? ''}
          placeholder="Name / Title"
          className="font-script font-bold text-center mt-2 px-2"
          onChange={handleName}
          onCommit={handleCommit}
          onEditStart={() => setItemEditing(itemId, true)}
          onEditEnd={() => setItemEditing(itemId, false)}
        />

        <EditableText
          value={item.role ?? ''}
          placeholder="role / description"
          className="text-xs text-center text-cork-red tracking-[1px] mt-0.5 mb-2 px-2"
          onChange={handleRole}
          onCommit={handleCommit}
          onEditStart={() => setItemEditing(itemId, true)}
          onEditEnd={() => setItemEditing(itemId, false)}
        />
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void handleFile(e)} />
    </NodeShell>
  );
}

export default memo(PhotoCardNode);
