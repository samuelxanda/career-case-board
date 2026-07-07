import { memo, useCallback } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import type { ItemType } from '../../../types';
import EditableText from '../../ui/EditableText';
import { NodePin, NodeShell } from '../../ui/NodeChrome';
import { useUiStore } from '../../../stores/uiStore';
import { schedulePersist } from '../../../lib/persistQueue';
import { useBoardItem } from '../../../hooks/useBoardItem';
import { useNodeActions } from '../../../hooks/useNodeActions';
import { useNodeVisualState } from '../../../hooks/useNodeVisualState';

const TYPE_COLORS: Record<string, string> = {
  person: '#4a90d9',
  organization: '#7b5ea7',
  role: '#2d8a6e',
  event: '#c97b2e',
  artifact: '#8b6914',
  skill: '#3a7ca5',
  location: '#9b4d4d',
};

const TYPE_LABELS: Record<string, string> = {
  person: 'PERSON',
  organization: 'ORG',
  role: 'ROLE',
  event: 'EVENT',
  artifact: 'ARTIFACT',
  skill: 'SKILL',
  location: 'LOCATION',
};

export type ResearchNodeData = { itemId: string; nodeType?: ItemType };
export type ResearchNodeType = Node<ResearchNodeData, ItemType>;

function ResearchCardNode({ id, data, selected }: NodeProps<ResearchNodeType>) {
  const itemId = data.itemId ?? id;
  const item = useBoardItem(itemId);
  const { isArmed, isConnectTarget, dimmed } = useNodeVisualState(itemId);
  const armedPinId = useUiStore((s) => s.armedPinId);
  const nodeType = data.nodeType ?? item?.type ?? 'person';
  const color = TYPE_COLORS[nodeType] ?? '#8B6914';
  const label = TYPE_LABELS[nodeType] ?? String(nodeType).toUpperCase();
  const setItemEditing = useUiStore((s) => s.setItemEditing);
  const { updateItem, onPinClick, onDelete, onSelect } = useNodeActions(itemId);

  const handleTitle = useCallback(
    (text: string) => {
      updateItem(itemId, { title: text });
      schedulePersist(itemId);
    },
    [itemId, updateItem]
  );

  const handleBody = useCallback(
    (text: string) => {
      updateItem(itemId, { body: text });
      schedulePersist(itemId);
    },
    [itemId, updateItem]
  );

  const handleCommit = useCallback(() => schedulePersist(itemId), [itemId]);

  if (!item) return null;

  return (
    <div onClick={onSelect}>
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
        <div className="bg-white w-[200px] shadow-[0_8px_16px_rgba(0,0,0,0.35)] select-none border-t-4" style={{ borderColor: color }}>
          <div className="text-[9px] font-bold tracking-widest px-2 pt-2" style={{ color }}>{label}</div>
          <EditableText
            value={item.title ?? ''}
            placeholder="Untitled"
            className="font-bold text-sm px-2 pt-1"
            onChange={handleTitle}
            onCommit={handleCommit}
            onEditStart={() => setItemEditing(itemId, true)}
            onEditEnd={() => setItemEditing(itemId, false)}
          />
          <EditableText
            value={item.body ?? ''}
            placeholder="Details..."
            className="text-xs text-gray-600 px-2 pb-2 min-h-[2em]"
            onChange={handleBody}
            onCommit={handleCommit}
            onEditStart={() => setItemEditing(itemId, true)}
            onEditEnd={() => setItemEditing(itemId, false)}
          />
        </div>
      </NodeShell>
    </div>
  );
}

export default memo(ResearchCardNode);
