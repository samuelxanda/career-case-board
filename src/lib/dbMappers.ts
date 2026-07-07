import type { BoardItem, Connection, DbEdge, DbNode, ItemType, Source } from '../types';

const RESEARCH_TYPES = new Set<ItemType>([
  'person', 'organization', 'role', 'event', 'artifact', 'skill', 'location',
]);

function parseSources(raw: unknown): Source[] {
  if (Array.isArray(raw)) return raw as Source[];
  return [];
}

/** Strip huge base64 blobs — never send these to the database. */
export function sanitizePropertiesForDb(
  props: Record<string, unknown>
): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (key === '_legacy_img') continue;
    if (typeof value === 'string' && value.startsWith('data:') && value.length > 256) continue;
    next[key] = value;
  }
  return next;
}

export function nodeToBoardItem(row: DbNode): BoardItem {
  const props = (row.properties ?? {}) as Record<string, unknown>;
  const type = row.node_type as ItemType;
  const legacyImg = props._legacy_img as string | undefined;

  const item: BoardItem = {
    id: row.id,
    type,
    x: row.x,
    y: row.y,
    zIndex: row.z_index ?? 10,
    tags: row.tags ?? [],
    source: row.source ?? '',
    sources: parseSources(row.sources),
    properties: { ...props },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  if (type === 'note') {
    item.text = (props.text as string) ?? row.body ?? '';
  } else if (type === 'card') {
    item.tag = row.tag ?? (props.tag as string) ?? '';
    item.title = row.title ?? (props.title as string) ?? '';
    item.body = row.body ?? (props.body as string) ?? '';
  } else if (type === 'photo') {
    item.name = row.title ?? (props.name as string) ?? '';
    item.role = row.body ?? (props.role as string) ?? '';
    const imgKey = props.img_key as string | undefined;
    item.imgUrl = row.img_url || undefined;
    item.img = row.img_url || legacyImg || undefined;
    if (imgKey) item.properties = { ...item.properties, img_key: imgKey };
  } else {
    item.title = row.title ?? (props.name as string) ?? '';
    item.body = row.body ?? '';
    Object.assign(item.properties ?? {}, props);
  }

  return item;
}

export function edgeToConnection(row: DbEdge): Connection {
  return {
    id: row.id,
    from: row.from_node_id,
    to: row.to_node_id,
    relationshipType: row.relationship_type ?? 'related',
    confidence: (row.confidence as Connection['confidence']) ?? 'confirmed',
    startDate: row.start_date || undefined,
    endDate: row.end_date || undefined,
    sources: parseSources(row.sources),
    properties: row.properties ?? {},
  };
}

export function boardItemToNodeRow(item: BoardItem, boardId: string): Record<string, unknown> {
  const props = sanitizePropertiesForDb({ ...(item.properties ?? {}) });

  if (item.type === 'note') {
    props.text = item.text ?? '';
  } else if (item.type === 'card') {
    props.title = item.title;
    props.body = item.body;
  } else if (item.type === 'photo') {
    props.name = item.name;
    props.role = item.role;
    if (item.properties?.img_key) props.img_key = item.properties.img_key;
  } else if (RESEARCH_TYPES.has(item.type)) {
    if (item.title) props.name = item.title;
    if (item.body) props.body = item.body;
  }

  return {
    id: item.id,
    board_id: boardId,
    node_type: item.type,
    x: item.x,
    y: item.y,
    z_index: item.zIndex,
    title:
      item.type === 'photo'
        ? item.name ?? ''
        : item.title ?? (props.name as string) ?? '',
    body:
      item.type === 'note'
        ? item.text ?? ''
        : item.type === 'photo'
          ? item.role ?? ''
          : item.body ?? '',
    tag: item.tag ?? '',
    img_url: item.imgUrl ?? (item.img?.startsWith('http') ? item.img : ''),
    tags: item.tags ?? [],
    properties: props,
    source: item.source ?? '',
    sources: item.sources ?? [],
    created_at: item.createdAt,
    updated_at: item.updatedAt,
  };
}

export function connectionToEdgeRow(conn: Connection, boardId: string): Record<string, unknown> {
  return {
    id: conn.id,
    board_id: boardId,
    from_node_id: conn.from,
    to_node_id: conn.to,
    relationship_type: conn.relationshipType ?? 'related',
    confidence: conn.confidence ?? 'confirmed',
    start_date: conn.startDate ?? '',
    end_date: conn.endDate ?? '',
    properties: conn.properties ?? {},
    sources: conn.sources ?? [],
  };
}
