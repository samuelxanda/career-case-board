import { memo, useCallback, useRef } from 'react';
import type { Node, NodeProps } from '@xyflow/react';
import { Handle, Position } from '@xyflow/react';

export type PhotoCardData = {
  img?: string;
  name: string;
  role: string;
  onUpdate?: (id: string, data: { name?: string; role?: string; img?: string }) => void;
  onDelete?: (id: string) => void;
  onPinClick?: (id: string) => void;
  onUpload?: (id: string) => void;
  isArmed?: boolean;
};

export type PhotoCardType = Node<PhotoCardData, 'photo'>;

function PhotoCardNode({ id, data, selected }: NodeProps<PhotoCardType>) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleName = useCallback(
    (e: React.FormEvent<HTMLDivElement>) => {
      data.onUpdate?.(id, { name: (e.target as HTMLDivElement).textContent || '' });
    },
    [id, data]
  );

  const handleRole = useCallback(
    (e: React.FormEvent<HTMLDivElement>) => {
      data.onUpdate?.(id, { role: (e.target as HTMLDivElement).textContent || '' });
    },
    [id, data]
  );

  const handleSlotClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      data.onUpload?.(id);
      fileRef.current?.click();
    },
    [id, data]
  );

  const handleFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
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
          data.onUpdate?.(id, { img: dataUrl });
        };
        img.src = ev.target!.result as string;
      };
      reader.readAsDataURL(file);
      e.target.value = '';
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

      {/* Photo card body */}
      <div className="bg-white w-[220px] shadow-[0_8px_16px_rgba(0,0,0,0.4)] select-none">
        {/* Image slot */}
        <div
          className="w-full h-[170px] bg-[#4a4a4a] flex items-center justify-center overflow-hidden cursor-pointer"
          onClick={handleSlotClick}
        >
          {data.img ? (
            <img src={data.img} alt="" className="w-full h-full object-cover" />
          ) : (
            <svg width="60" height="60" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8" r="4" stroke="#ddd" strokeWidth="1.4" />
              <path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" stroke="#ddd" strokeWidth="1.4" />
            </svg>
          )}
        </div>

        {/* Caption */}
        <div
          contentEditable
          suppressContentEditableWarning
          className="font-script font-bold text-center mt-2 outline-none cursor-text px-2"
          onInput={handleName}
          dangerouslySetInnerHTML={{ __html: data.name || 'Name / Title' }}
        />

        {/* Role */}
        <div
          contentEditable
          suppressContentEditableWarning
          className="text-[10px] text-center text-cork-red tracking-[1px] mt-0.5 mb-2 outline-none cursor-text px-2"
          onInput={handleRole}
          dangerouslySetInnerHTML={{ __html: data.role || 'role / description' }}
        />
      </div>

      {/* Hidden file input */}
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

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

export default memo(PhotoCardNode);
