import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  useNodesState,
  useReactFlow,
  type Node,
  type Edge,
  type NodeTypes,
  type EdgeTypes,
  type NodeChange,
  applyNodeChanges,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import StickyNoteNode from './CustomNodes/StickyNoteNode';
import IndexCardNode from './CustomNodes/IndexCardNode';
import PhotoCardNode from './CustomNodes/PhotoCardNode';
import ResearchCardNode from './CustomNodes/ResearchCardNode';
import StringEdge from './edges/StringEdge';
import { useBoardStore } from '../../stores/boardStore';
import { useUiStore } from '../../stores/uiStore';
import type { BoardItem, ItemType } from '../../types';
import { schedulePersist } from '../../lib/persistQueue';

const RESEARCH_TYPES = new Set<ItemType>([
  'person', 'organization', 'role', 'event', 'artifact', 'skill', 'location',
]);

const nodeTypes: NodeTypes = {
  note: StickyNoteNode,
  card: IndexCardNode,
  photo: PhotoCardNode,
  person: ResearchCardNode,
  organization: ResearchCardNode,
  role: ResearchCardNode,
  event: ResearchCardNode,
  artifact: ResearchCardNode,
  skill: ResearchCardNode,
  location: ResearchCardNode,
};

const edgeTypes: EdgeTypes = { string: StringEdge };

const DEFAULT_EDGE_OPTIONS = { type: 'string' as const, zIndex: 1000 };

function itemMatchesSearch(item: BoardItem, q: string): boolean {
  if (!q) return true;
  const lower = q.toLowerCase();
  const hay = [
    item.text, item.title, item.body, item.name, item.role, item.tag, item.source,
    ...(item.tags ?? []),
    JSON.stringify(item.properties ?? {}),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return hay.includes(lower);
}

function edgeStyle(confidence?: string, selected?: boolean): React.CSSProperties {
  const stroke = selected ? '#c93028' : '#a4231c';
  if (confidence === 'suspected') return { stroke, strokeDasharray: '8 4' };
  if (confidence === 'unverified') return { stroke, strokeDasharray: '3 5', opacity: 0.75 };
  return { stroke };
}

function structureSignature(items: BoardItem[]): string {
  return items
    .map((i) => `${i.id}:${i.type}:${Math.round(i.x)}:${Math.round(i.y)}`)
    .join('|');
}

function buildNodes(
  items: BoardItem[],
  armedPinId: string | null,
  selectedItemId: string | null,
  connecting: boolean,
  draggingId: string | null
): Node[] {
  return items.map((item) => {
    const isResearch = RESEARCH_TYPES.has(item.type);
    const baseZ = item.zIndex ?? 10;
    const lifted =
      item.id === armedPinId ||
      item.id === selectedItemId ||
      item.id === draggingId;
    return {
      id: item.id,
      type: item.type,
      position: { x: item.x, y: item.y },
      draggable: !connecting,
      selected: item.id === selectedItemId,
      zIndex: lifted ? 2000 : baseZ,
      data: {
        itemId: item.id,
        nodeType: isResearch ? item.type : undefined,
        baseZIndex: baseZ,
      },
    };
  });
}

function applyLift(
  nodes: Node[],
  armedPinId: string | null,
  selectedItemId: string | null,
  connecting: boolean,
  draggingId: string | null
): Node[] {
  return nodes.map((node) => {
    const baseZ = (node.data as { baseZIndex?: number }).baseZIndex ?? 10;
    const lifted =
      node.id === armedPinId ||
      node.id === selectedItemId ||
      node.id === draggingId;
    return {
      ...node,
      selected: node.id === selectedItemId,
      zIndex: lifted ? 2000 : baseZ,
      draggable: !connecting,
    };
  });
}

function FitViewOnce() {
  const { fitView } = useReactFlow();
  const fitted = useRef(false);
  const count = useBoardStore((s) => s.items.length);

  useEffect(() => {
    if (!fitted.current && count > 0) {
      fitted.current = true;
      requestAnimationFrame(() => {
        void fitView({ padding: 0.3 });
      });
    }
  }, [count, fitView]);

  return null;
}

function CanvasInner() {
  const boardItems = useBoardStore((s) => s.items);
  const boardConnections = useBoardStore((s) => s.connections);
  const selectedItemId = useBoardStore((s) => s.selectedItemId);
  const selectedConnectionId = useBoardStore((s) => s.selectedConnectionId);
  const updateItem = useBoardStore((s) => s.updateItem);
  const deleteItem = useBoardStore((s) => s.deleteItem);
  const removeConnection = useBoardStore((s) => s.removeConnection);
  const setSelectedItemId = useBoardStore((s) => s.setSelectedItemId);
  const setSelectedConnectionId = useBoardStore((s) => s.setSelectedConnectionId);

  const armedPinId = useUiStore((s) => s.armedPinId);
  const setArmedPin = useUiStore((s) => s.setArmedPin);
  const setConnectMode = useUiStore((s) => s.setConnectMode);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const hideUnverified = useUiStore((s) => s.hideUnverified);

  const connecting = armedPinId !== null;
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  const isDraggingRef = useRef(false);
  const draggingIdRef = useRef<string | null>(null);
  const armedPinIdRef = useRef(armedPinId);
  const selectedItemIdRef = useRef(selectedItemId);
  const connectingRef = useRef(connecting);
  armedPinIdRef.current = armedPinId;
  selectedItemIdRef.current = selectedItemId;
  connectingRef.current = connecting;

  const actionsRef = useRef({ updateItem, deleteItem, removeConnection });
  actionsRef.current = { updateItem, deleteItem, removeConnection };
  const boardItemsRef = useRef(boardItems);
  boardItemsRef.current = boardItems;

  const structureSig = useMemo(() => structureSignature(boardItems), [boardItems]);

  const filteredItems = useMemo(
    () => boardItems.filter((i) => itemMatchesSearch(i, searchQuery)),
    [boardItems, searchQuery]
  );
  const visibleIds = useMemo(() => new Set(filteredItems.map((i) => i.id)), [filteredItems]);

  const [nodes, setNodes] = useNodesState<Node>([]);

  // Rebuild nodes when cards are added/removed/repositioned in store — never mid-drag
  useEffect(() => {
    if (isDraggingRef.current) return;
    setNodes(
      buildNodes(
        boardItemsRef.current,
        armedPinIdRef.current,
        selectedItemIdRef.current,
        connectingRef.current,
        draggingIdRef.current
      )
    );
  }, [structureSig, setNodes]);

  // Patch lift/draggable without resetting positions
  useEffect(() => {
    if (isDraggingRef.current) return;
    setNodes((nds) =>
      applyLift(
        nds,
        armedPinId,
        selectedItemId,
        connecting,
        draggingIdRef.current
      )
    );
  }, [armedPinId, selectedItemId, connecting, setNodes]);

  const edges = useMemo(
    () =>
      boardConnections
        .filter((c) => !hideUnverified || c.confidence !== 'unverified')
        .filter((c) => !searchQuery || (visibleIds.has(c.from) && visibleIds.has(c.to)))
        .map((conn) => ({
          id: conn.id,
          source: conn.from,
          target: conn.to,
          sourceHandle: 'out',
          targetHandle: 'in',
          type: 'string',
          selected: conn.id === selectedConnectionId,
          style: edgeStyle(conn.confidence, conn.id === selectedConnectionId),
          zIndex: 1000,
        })),
    [boardConnections, hideUnverified, searchQuery, visibleIds, selectedConnectionId]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setArmedPin(null);
        setConnectMode(false);
      }
      if (e.key === 'Delete' && selectedConnectionId) {
        void removeConnection(selectedConnectionId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedConnectionId, setArmedPin, setConnectMode, removeConnection]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      if (connectingRef.current) return;

      for (const change of changes) {
        if (change.type === 'position') {
          if (change.dragging === true) {
            isDraggingRef.current = true;
            draggingIdRef.current = change.id;
          } else if (change.dragging === false) {
            isDraggingRef.current = false;
            draggingIdRef.current = null;
            if (change.position) {
              actionsRef.current.updateItem(change.id, {
                x: change.position.x,
                y: change.position.y,
              });
              schedulePersist(change.id);
            }
          }
        }
      }

      setNodes((nds) =>
        applyLift(
          applyNodeChanges(changes, nds),
          armedPinIdRef.current,
          selectedItemIdRef.current,
          connectingRef.current,
          draggingIdRef.current
        )
      );
    },
    [setNodes]
  );

  const onEdgeClick = useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      // Don't delete strings while linking — easy to hit them by accident
      if (armedPinIdRef.current !== null || useUiStore.getState().connectMode) {
        setSelectedConnectionId(edge.id);
        return;
      }
      void removeConnection(edge.id);
    },
    [removeConnection, setSelectedConnectionId]
  );

  const onNodesDelete = useCallback((deletedNodes: Node[]) => {
    for (const node of deletedNodes) actionsRef.current.deleteItem(node.id);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedItemId(null);
    setSelectedConnectionId(null);
    setArmedPin(null);
    setConnectMode(false);
  }, [setSelectedItemId, setSelectedConnectionId, setArmedPin, setConnectMode]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
      elevateNodesOnSelect={false}
      zIndexMode="manual"
      onNodesChange={onNodesChange}
      onEdgeClick={onEdgeClick}
      onNodesDelete={onNodesDelete}
      onPaneClick={onPaneClick}
      minZoom={0.15}
      maxZoom={4}
      nodesDraggable={!connecting}
      nodesConnectable={false}
      edgesFocusable={false}
      panOnDrag
      zoomOnScroll
      zoomOnPinch
      panOnScroll={isMobile}
      selectNodesOnDrag={false}
      deleteKeyCode="Delete"
      className="bg-cork-light"
      style={{ background: '#c49a6c' }}
    >
      <FitViewOnce />
      <Background variant={BackgroundVariant.Dots} gap={110} size={2} color="rgba(90,58,28,0.15)" />
      <Controls showInteractive={false} className="!bg-cork-mid !text-cork-gold !border-cork-gold !rounded" />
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
