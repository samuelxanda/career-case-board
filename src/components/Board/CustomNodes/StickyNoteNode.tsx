import { memo, useCallback } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import { Handle, Position } from '@xyflow/react';

export type StickyNoteData = {
  text: string;
  onUpdate?: (id: string, data: { text?: string }) => void;
  onDelete?: (id: string) => void;
  onPinClick?: (id: string) => void;
  isArmed?: boolean;
};

export type StickyNoteType = Node<StickyNoteData, 'note'>;

function StickyNoteNode({ id, data, selected }: NodeProps<StickyNoteType>) {
  const handleInput = useCallback(
    (e: React.FormEvent<HTMLDivElement>) => {
      data.onUpdate?.(id, { text: (e.target as HTMLDivElement).textContent || '' });
    },
    [id, data]
  );

  return (
    <div
      className="relative cursor-grab active:cursor-grabbing"
      style={{ touchAction: 'none' }}
    >
      {/* Pin */}
      <div
        className={`absolute -top-[9px] left-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full cursor-crosshair z-10 ${
          data.isArmed
            ? 'shadow-[0_0_0_4px_rgba(255,215,0,0.7),0_3px_4px_rgba(0,0,0,0.45)]'
            : 'shadow-[0_3px_4px_rgba(0,0,0,0.45)]'
        }`}
        style={{
          background: 'radial-gradient(circle at 35% 30%, #ff8a70, #a4231c)',
        }}
        onClick={(e) => {
          e.stopPropagation();
          data.onPinClick?.(id);
        }}
      />

      <Handle type="source" position={Position.Top} style={{ opacity: 0 }} />
      <Handle type="target" position={Position.Bottom} style={{ opacity: 0 }} />

      {/* Note body */}
      <div
        className="bg-cork-note w-[190px] shadow-[0_6px_12px_rgba(0,0,0,0.3)] font-script text-[#332b00] text-sm leading-[1.4] select-none"
        style={{ padding: '14px 16px' }}
      >
        <div
          contentEditable
          suppressContentEditableWarning
          className="outline-none cursor-text min-h-[1em]"
          onInput={handleInput}
          onBlur={handleInput}
          dangerouslySetInnerHTML={{ __html: data.text || 'New note...' }}
        />
      </div>

      {/* Close button */}
      {selected && (
        <div
          className="absolute -top-[10px] -right-[10px] w-[22px] h-[22px] rounded-full bg-cork-dark text-cork-gold text-xs leading-[22px] text-center cursor-pointer z-11 shadow-[0_2px_4px_rgba(0,0,0,0.4)]"
          onClick={(e) => {
            e.stopPropagation();
            data.onDelete?.(id);
          }}
        >
          ×
        </div>
      )}
    </div>
  );
}

export default memo(StickyNoteNode);
