import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useBoardStore } from '../../stores/boardStore';
import AppShell from '../Layout/AppShell';

export default function TimelineView() {
  const navigate = useNavigate();
  const { workspaceId, boardId } = useParams<{ workspaceId: string; boardId: string }>();
  const items = useBoardStore((s) => s.items);
  const connections = useBoardStore((s) => s.connections);
  const boardName = useBoardStore((s) => s.boardName);

  const timelineItems = useMemo(() => {
    return items
      .filter((i) => i.type === 'role' || i.type === 'event')
      .map((i) => {
        const props = i.properties ?? {};
        const start = (props.start_date as string) ?? (props.startDate as string) ?? i.createdAt;
        return { ...i, sortDate: start };
      })
      .sort((a, b) => new Date(a.sortDate).getTime() - new Date(b.sortDate).getTime());
  }, [items]);

  const personForRole = (roleId: string) => {
    const edge = connections.find(
      (c) =>
        (c.from === roleId || c.to === roleId) &&
        (c.relationshipType === 'works_at' || c.relationshipType === 'related')
    );
    if (!edge) return null;
    const personId = edge.from === roleId ? edge.to : edge.from;
    return items.find((i) => i.id === personId && i.type === 'person');
  };

  return (
    <AppShell title={`Timeline — ${boardName}`} showBack>
      <div className="p-4 max-w-lg mx-auto">
        {timelineItems.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-cork-gold/70 text-sm mb-2">No timeline entries yet.</p>
            <p className="text-cork-gold/60 text-xs">
              Add Role or Event nodes with dates on your board to see them here.
            </p>
          </div>
        ) : (
          <div className="relative border-l-2 border-cork-gold/40 ml-4 pl-6 space-y-6">
            {timelineItems.map((item) => {
              const person = item.type === 'role' ? personForRole(item.id) : null;
              const props = item.properties ?? {};
              const end = (props.end_date as string) ?? (props.endDate as string);
              return (
                <div key={item.id} className="relative">
                  <div className="absolute -left-[29px] w-3 h-3 rounded-full bg-cork-gold" aria-hidden />
                  <div className="text-xs text-cork-gold/70 font-[monospace]">
                    {new Date(item.sortDate).toLocaleDateString()}
                    {end ? ` — ${new Date(end).toLocaleDateString()}` : ''}
                  </div>
                  <div className="text-cork-gold font-bold text-sm capitalize">{item.type}</div>
                  <div className="text-cork-gold text-sm">{item.title ?? item.body}</div>
                  {person && (
                    <div className="text-cork-gold/70 text-xs">Person: {person.title}</div>
                  )}
                  <button
                    onClick={() => {
                      if (workspaceId && boardId) {
                        navigate(`/workspace/${workspaceId}/board/${boardId}`, {
                          state: { selectItemId: item.id },
                        });
                      }
                    }}
                    className="text-xs text-cork-gold underline mt-1 min-h-[44px] btn-focus"
                  >
                    View on board
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
