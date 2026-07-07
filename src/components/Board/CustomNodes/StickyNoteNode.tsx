import { memo, useCallback } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import EditableText from '../../ui/EditableText';
import { NodePin, NodeShell } from '../../ui/NodeChrome';
import { useUiStore } from '../../../stores/uiStore';
import { schedulePersist } from '../../../lib/persistQueue';
import { useBoardItem } from '../../../hooks/useBoardItem';
import { useNodeActions } from '../../../hooks/useNodeActions';
import { useNodeVisualState } from '../../../hooks/useNodeVisualState';

export type StickyNoteData = { itemId: string };
export type StickyNoteType = Node<StickyNoteData, 'note'>;

function StickyNoteNode({ id, data, selected }: NodeProps<StickyNoteType>) {
  const itemId = data.itemId ?? id;
  const item = useBoardItem(itemId);
  const { isArmed, isConnectTarget, dimmed } = useNodeVisualState(itemId);
  const armedPinId = useUiStore((s) => s.armedPinId);
  const setItemEditing = useUiStore((s) => s.setItemEditing);
  const { updateItem, onPinClick, onDelete } = useNodeActions(itemId);

  const handleChange = useCallback(
    (text: string) => {
      updateItem(itemId, { text });
      schedulePersist(itemId);
    },
    [itemId, updateItem]
  );

  const handleCommit = useCallback(() => schedulePersist(itemId), [itemId]);

  if (!item) return null;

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
      <div
        className="bg-cork-note w-[190px] shadow-[0_6px_12px_rgba(0,0,0,0.3)] font-script text-cork-note-ink text-sm leading-[1.4] select-none"
        style={{ padding: '14px 16px' }}
      >
        <EditableText
          value={item.text ?? ''}
          placeholder="New note..."
          className="min-h-[1em]"
          onChange={handleChange}
          onCommit={handleCommit}
          onEditStart={() => setItemEditing(itemId, true)}
          onEditEnd={() => setItemEditing(itemId, false)}
        />
      </div>
    </NodeShell>
  );
}

export default memo(StickyNoteNode);
