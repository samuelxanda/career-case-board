import type { ReactNode } from 'react';
import { Handle, Position } from '@xyflow/react';

export function NodePin({
  isArmed,
  isConnectTarget,
  onClick,
}: {
  isArmed: boolean;
  isConnectTarget?: boolean;
  onClick: (e?: React.MouseEvent) => void;
}) {
  return (
    <button
      type="button"
      aria-label={isArmed ? 'Cancel connection' : 'Connect from here'}
      onClick={onClick}
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute -top-[22px] left-1/2 -translate-x-1/2 w-11 h-11 flex items-center justify-center cursor-crosshair z-20 bg-transparent border-none p-0 nodrag nopan"
    >
      <span
        className={`w-[18px] h-[18px] rounded-full transition-transform ${
          isArmed
            ? 'shadow-[0_0_0_5px_rgba(255,215,0,0.9),0_3px_6px_rgba(0,0,0,0.5)] scale-125'
            : isConnectTarget
              ? 'shadow-[0_0_0_4px_rgba(233,220,192,0.95),0_3px_4px_rgba(0,0,0,0.45)] scale-110'
              : 'shadow-[0_3px_4px_rgba(0,0,0,0.45)]'
        }`}
        style={{ background: 'radial-gradient(circle at 35% 30%, #ff8a70, #a4231c)' }}
      />
    </button>
  );
}

export function NodeHandles() {
  return (
    <>
      <Handle
        type="source"
        id="out"
        position={Position.Top}
        className="!opacity-0 !w-1 !h-1 !top-0 !left-1/2 !-translate-x-1/2 !border-0 !min-w-0 !min-h-0"
      />
      <Handle
        type="target"
        id="in"
        position={Position.Top}
        className="!opacity-0 !w-1 !h-1 !top-0 !left-1/2 !-translate-x-1/2 !border-0 !min-w-0 !min-h-0"
      />
    </>
  );
}

export function NodeDeleteButton({ onClick }: { onClick: (e?: React.MouseEvent) => void }) {
  return (
    <button
      type="button"
      aria-label="Delete item"
      onClick={onClick}
      className="absolute -top-[11px] -right-[11px] w-11 h-11 flex items-center justify-center z-11 bg-transparent border-none p-0 btn-focus nodrag nopan"
    >
      <span className="w-[22px] h-[22px] rounded-full bg-cork-dark text-cork-gold text-xs leading-[22px] text-center shadow-[0_2px_4px_rgba(0,0,0,0.4)]">
        ×
      </span>
    </button>
  );
}

export function NodeShell({
  dimmed,
  children,
  pin,
  selected,
  onDelete,
  connecting,
}: {
  dimmed: boolean;
  children: ReactNode;
  pin: ReactNode;
  selected?: boolean;
  onDelete: (e?: React.MouseEvent) => void;
  connecting?: boolean;
}) {
  return (
    <div
      className={`relative cursor-grab active:cursor-grabbing ${dimmed ? 'opacity-30' : ''}`}
      style={{ touchAction: 'none' }}
    >
      {pin}
      <NodeHandles />
      {children}
      {selected && !connecting && <NodeDeleteButton onClick={onDelete} />}
    </div>
  );
}
