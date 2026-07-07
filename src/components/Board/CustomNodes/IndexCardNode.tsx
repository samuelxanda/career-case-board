import { memo, useCallback } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import EditableText from '../../ui/EditableText';
import { NodePin, NodeShell } from '../../ui/NodeChrome';
import { useUiStore } from '../../../stores/uiStore';
import { schedulePersist } from '../../../lib/persistQueue';
import { useBoardItem } from '../../../hooks/useBoardItem';
import { useNodeActions } from '../../../hooks/useNodeActions';
import { useNodeVisualState } from '../../../hooks/useNodeVisualState';

export type IndexCardData = { itemId: string };
export type IndexCardType = Node<IndexCardData, 'card'>;

function IndexCardNode({ id, data, selected }: NodeProps<IndexCardType>) {
  const itemId = data.itemId ?? id;
  const item = useBoardItem(itemId);
  const { isArmed, isConnectTarget, dimmed } = useNodeVisualState(itemId);
  const armedPinId = useUiStore((s) => s.armedPinId);
  const setItemEditing = useUiStore((s) => s.setItemEditing);
  const { updateItem, onPinClick, onDelete } = useNodeActions(itemId);

  const makeChange = useCallback(
    (field: 'tag' | 'title' | 'body') => (text: string) => {
      updateItem(itemId, { [field]: text });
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
      <div className="bg-cork-card w-[200px] shadow-[0_6px_12px_rgba(0,0,0,0.3)] p-3 select-none">
        <EditableText
          value={item.tag ?? ''}
          placeholder="TAG"
          className="text-xs text-cork-red tracking-[1px] font-bold mb-1"
          onChange={makeChange('tag')}
          onCommit={handleCommit}
          onEditStart={() => setItemEditing(itemId, true)}
          onEditEnd={() => setItemEditing(itemId, false)}
        />
        <EditableText
          value={item.title ?? ''}
          placeholder="Title"
          className="text-sm font-bold mb-1.5 text-cork-ink"
          onChange={makeChange('title')}
          onCommit={handleCommit}
          onEditStart={() => setItemEditing(itemId, true)}
          onEditEnd={() => setItemEditing(itemId, false)}
        />
        <EditableText
          value={item.body ?? ''}
          placeholder="Notes..."
          className="font-script text-[13px] text-cork-ink/80 leading-[1.35] min-h-[2em]"
          onChange={makeChange('body')}
          onCommit={handleCommit}
          onEditStart={() => setItemEditing(itemId, true)}
          onEditEnd={() => setItemEditing(itemId, false)}
        />
      </div>
    </NodeShell>
  );
}

export default memo(IndexCardNode);
