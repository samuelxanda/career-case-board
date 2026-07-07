import { memo, useCallback } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import { Handle, Position } from '@xyflow/react';

export type IndexCardData = {
  tag: string;
  title: string;
  body: string;
  onUpdate?: (id: string, data: { tag?: string; title?: string; body?: string }) => void;
  onDelete?: (id: string) => void;
  onPinClick?: (id: string) => void;
  isArmed?: boolean;
};

export type IndexCardType = Node<IndexCardData, 'card'>;

function IndexCardNode({ id, data, selected }: NodeProps<IndexCardType>) {
  const makeHandler = useCallback(
    (field: 'tag' | 'title' | 'body') =>
      (e: React.FormEvent<HTMLDivElement>) => {
        data.onUpdate?.(id, { [field]: (e.target as HTMLDivElement).textContent || '' });
      },
    [id, data]
  );

  return (
    <div className="relative cursor-grab active:cursor-grabbing" style={{ touchAction: 'none' }}>
      {/* Pin */}
      <div
        className={`absolute -top-[9px] left-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full cursor-crosshair z-10 ${
          data.isArmed
            ? 'shadow-[0_0_0_4px_rgba(255,215,0,0.7),0_3px_4px_rgba(0,0,0,0.45)]'
            : 'shadow-[0_3px_4px_rgba(0,0,0,0.45)]'
        }`}
        style={{ background: 'radial-gradient(circle at 35% 30%, #ff8a70, #a4231c)' }}
        onClick={(e) => { e.stopPropagation(); data.onPinClick?.(id); }}
      />

      <Handle type="source" position={Position.Top} style={{ opacity: 0 }} />
      <Handle type="target" position={Position.Bottom} style={{ opacity: 0 }} />

      {/* Card body */}
      <div className="bg-cork-card w-[200px] shadow-[0_6px_12px_rgba(0,0,0,0.3)] p-3 select-none">
        <div
          contentEditable
          suppressContentEditableWarning
          className="text-[10px] text-cork-red tracking-[1px] font-bold mb-1 outline-none cursor-text"
          onInput={makeHandler('tag')}
          dangerouslySetInnerHTML={{ __html: data.tag || 'TAG' }}
        />
        <div
          contentEditable
          suppressContentEditableWarning
          className="text-sm font-bold mb-1.5 text-[#2b2118] outline-none cursor-text"
          onInput={makeHandler('title')}
          dangerouslySetInnerHTML={{ __html: data.title || 'Title' }}
        />
        <div
          contentEditable
          suppressContentEditableWarning
          className="font-script text-[13px] text-[#3a2f22] outline-none cursor-text leading-[1.35]"
          onInput={makeHandler('body')}
          dangerouslySetInnerHTML={{ __html: data.body || 'Notes...' }}
        />
      </div>

      {/* Close button */}
      {selected && (
        <div
          className="absolute -top-[10px] -right-[10px] w-[22px] h-[22px] rounded-full bg-cork-dark text-cork-gold text-xs leading-[22px] text-center cursor-pointer z-11 shadow-[0_2px_4px_rgba(0,0,0,0.4)]"
          onClick={(e) => { e.stopPropagation(); data.onDelete?.(id); }}
        >
          ×
        </div>
      )}
    </div>
  );
}

export default memo(IndexCardNode);
