import { useCallback, useMemo, useRef, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  type Node,
  type Edge,
  type NodeTypes,
  type Connection,
  useReactFlow,
  ReactFlowProvider,
  Panel,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import StickyNoteNode from './CustomNodes/StickyNoteNode';
import IndexCardNode from './CustomNodes/IndexCardNode';
import PhotoCardNode from './CustomNodes/PhotoCardNode';
import { useBoardStore } from '../../stores/boardStore';
import { useUiStore } from '../../stores/uiStore';
import type { BoardItem } from '../../types';

const nodeTypes: NodeTypes = {
  note: StickyNoteNode,
  card: IndexCardNode,
  photo: PhotoCardNode,
};

function CanvasInner() {
  const reactFlow = useReactFlow();
  const boardItems = useBoardStore((s) => s.items);
  const boardConnections = useBoardStore((s) => s.connections);
  const updateItem = useBoardStore((s) => s.updateItem);
  const deleteItem = useBoardStore((s) => s.deleteItem);
  const addConnection = useBoardStore((s) => s.addConnection);
  const removeConnection = useBoardStore((s) => s.removeConnection);
  const saveBoard = useBoardStore((s) => s.saveBoard);

  const connectMode = useUiStore((s) => s.connectMode);
  const armedPinId = useUiStore((s) => s.armedPinId);
  const setArmedPin = useUiStore((s) => s.setArmedPin);
  const hintVisible = useUiStore((s) => s.hintVisible);

  const saveTimer = useRef<ReturnType<typeof setTimeout>>();

  const scheduleSave = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveBoard(), 800);
  }, [saveBoard]);

  // Convert board items to React Flow nodes
  const nodes: Node[] = useMemo(() => {
    return boardItems.map((item) => ({
      id: item.id,
      type: item.type,
      position: { x: item.x, y: item.y },
      data: {
        ...item,
        isArmed: armedPinId === item.id,
        onUpdate: (id: string, data: Partial<BoardItem>) => {
          updateItem(id, data);
          scheduleSave();
        },
        onDelete: (id: string) => {
          deleteItem(id);
          scheduleSave();
        },
        onPinClick: (id: string) => {
          if (!connectMode) return;
          if (armedPinId === null) {
            setArmedPin(id);
          } else if (armedPinId === id) {
            setArmedPin(null);
          } else {
            addConnection(armedPinId, id);
            setArmedPin(null);
            scheduleSave();
          }
        },
        onUpload: (id: string) => {
          // Photo upload triggered from node
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = 'image/*';
          input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
              const img = new Image();
              img.onload = () => {
                const maxW = 280;
                const scale = Math.min(1, maxW / img.width);
                const w = img.width * scale;
                const h = img.height * scale;
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
                updateItem(id, { img: dataUrl });
                scheduleSave();
              };
              img.src = ev.target!.result as string;
            };
            reader.readAsDataURL(file);
          };
          input.click();
        },
      } as Record<string, unknown>,
    }));
  }, [boardItems, armedPinId, connectMode, updateItem, deleteItem, addConnection, setArmedPin, scheduleSave]);

  // Convert board connections to React Flow edges
  const edges: Edge[] = useMemo(() => {
    return boardConnections.map((conn) => ({
      id: conn.id,
      source: conn.from,
      target: conn.to,
      type: 'default',
      style: { stroke: '#a4231c', strokeWidth: 2.5 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#a4231c' },
      focusable: false,
    }));
  }, [boardConnections]);

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      addConnection(connection.source, connection.target);
      scheduleSave();
    },
    [addConnection, scheduleSave]
  );

  const onEdgeClick = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      if (!connectMode) return;
      removeConnection(edge.id);
      scheduleSave();
    },
    [connectMode, removeConnection, scheduleSave]
  );

  const onNodeDragStop = useCallback(
    (_: React.MouseEvent, node: Node) => {
      updateItem(node.id, { x: node.position.x, y: node.position.y });
      scheduleSave();
    },
    [updateItem, scheduleSave]
  );

  const defaultEdgeOptions = useMemo(
    () => ({
      style: { stroke: '#a4231c', strokeWidth: 2.5 },
      type: 'default',
    }),
    []
  );

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onConnect={onConnect}
      onEdgeClick={onEdgeClick}
      onNodeDragStop={onNodeDragStop}
      defaultEdgeOptions={defaultEdgeOptions}
      fitView
      fitViewOptions={{ padding: 0.3 }}
      minZoom={0.15}
      maxZoom={4}
      nodesDraggable={!connectMode}
      nodesConnectable={false}
      panOnDrag={!connectMode}
      zoomOnScroll={true}
      selectNodesOnDrag={false}
      deleteKeyCode="Delete"
      multiSelectionKeyCode="Shift"
      className="bg-cork-light"
      style={{ background: '#c49a6c' }}
    >
      <Background
        variant={BackgroundVariant.Dots}
        gap={110}
        size={2}
        color="rgba(90,58,28,0.15)"
      />
      <Controls
        showInteractive={false}
        className="!bg-cork-mid !text-cork-gold !border-cork-gold !rounded"
      />
    </ReactFlow>
  );
}

export default function BoardCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasInner />
    </ReactFlowProvider>
  );
}
