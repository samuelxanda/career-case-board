import type { BoardItem, Connection } from '../types';

export function exportBoardJson(
  boardName: string,
  items: BoardItem[],
  connections: Connection[]
): void {
  const blob = new Blob(
    [JSON.stringify({ name: boardName, items, connections }, null, 2)],
    { type: 'application/json' }
  );
  downloadBlob(blob, `${boardName.replace(/\s+/g, '_')}.json`);
}

export function exportBoardCsv(items: BoardItem[], connections: Connection[]): void {
  const nodeHeader = 'id,type,x,y,title,body,tags,source\n';
  const nodeRows = items
    .map((i) =>
      [
        i.id,
        i.type,
        i.x,
        i.y,
        csvEscape(i.title ?? i.name ?? i.text ?? ''),
        csvEscape(i.body ?? i.role ?? ''),
        csvEscape((i.tags ?? []).join(';')),
        csvEscape(i.source ?? ''),
      ].join(',')
    )
    .join('\n');

  const edgeHeader = 'id,from,to,relationship_type,confidence\n';
  const edgeRows = connections
    .map((c) =>
      [c.id, c.from, c.to, c.relationshipType ?? 'related', c.confidence ?? 'confirmed'].join(',')
    )
    .join('\n');

  downloadBlob(
    new Blob([nodeHeader + nodeRows], { type: 'text/csv' }),
    'nodes.csv'
  );
  downloadBlob(
    new Blob([edgeHeader + edgeRows], { type: 'text/csv' }),
    'edges.csv'
  );
}

function csvEscape(s: string): string {
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportCanvasPng(element: HTMLElement, filename: string) {
  const { toPng } = await import('html-to-image');
  const dataUrl = await toPng(element, { pixelRatio: 2, backgroundColor: '#c49a6c' });
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.click();
}
