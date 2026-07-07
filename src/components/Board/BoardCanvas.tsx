import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  type Node,
  type Edge,
  type NodeTypes,
  type NodeChange,
  type Connection,
  applyNodeChanges,
  applyEdgeChanges,
  type EdgeChange,
  ReactFlowProvider,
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

  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Local node/edge state for smooth React Flow interactions
  const [rfNodes, setRfNodes] = useState<Node[]>([]);
  const [rfEdges, setRfEdges] = useState<Edge[]>([]);

  const scheduleSave = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveBoard(), 800);
  }, [saveBoard]);

  // Sync board store to React Flow local state
  useMemo(() => {
    setRfNodes(
      boardItems.map((item) => ({
        id: item.id,
        type: item.type,
        position: { x: item.x, y: item.y },
        selected: false,
        data: {
          text: item.text,
          tag: item.tag,
          title: item.title,
          body: item.body,
          img: item.img,
          name: item.name,
          role: item.role,
          isArmed: armedPinId === item.id,
          onUpdate: (id: string, d: Partial<BoardItem>) => {
            updateItem(id, d);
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
        } as Record<string, unknown>,
      }))
    );
  }, [boardItems, armedPinId, connectMode, updateItem, deleteItem, addConnection, setArmedPin, scheduleSave]);

  useMemo(() => {
    setRfEdges(
      boardConnections.map((conn) => ({
        id: conn.id,
        source: conn.from,
        target: conn.to,
        type: 'default',
        style: { stroke: '#a4231c', strokeWidth: 2.5 },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#a4231c' },
      }))
    );
  }, [boardConnections]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setRfNodes((nds) => {
        const updated = applyNodeChanges(changes, nds);
        // Sync position changes to board store
        for (const change of changes) {
          if (change.type === 'position' && change.dragging === false && change.position) {
            updateItem(change.id, { x: change.position.x, y: change.position.y });
            scheduleSave();
          }
        }
        return updated;
      });
    },
    [updateItem, scheduleSave]
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      setRfEdges((eds) => applyEdgeChanges(changes, eds));
    },
    []
  );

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

  const onNodesDelete = useCallback(
    (deletedNodes: Node[]) => {
      for (const node of deletedNodes) {
        deleteItem(node.id);
      }
      scheduleSave();
    },
    [deleteItem, scheduleSave]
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
      nodes={rfNodes}
      edges={rfEdges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onEdgeClick={onEdgeClick}
      onNodesDelete={onNodesDelete}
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
