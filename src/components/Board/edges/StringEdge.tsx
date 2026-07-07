import {
  BaseEdge,
  getStraightPath,
  type EdgeProps,
} from '@xyflow/react';

/** Red string draped over cards — pin knots at each end. */
export default function StringEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  style,
  selected,
}: EdgeProps) {
  const [path] = getStraightPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
  });

  const stroke = (style?.stroke as string) ?? '#a4231c';
  const width = selected ? 3.5 : 2.5;

  return (
    <g className="string-edge">
      {/* Shadow strand underneath for depth */}
      <path
        d={path}
        fill="none"
        stroke="rgba(0,0,0,0.22)"
        strokeWidth={width + 1}
        strokeLinecap="round"
        pointerEvents="none"
        transform="translate(1 2)"
      />
      <BaseEdge
        id={id}
        path={path}
        style={{
          ...style,
          stroke,
          strokeWidth: width,
          strokeLinecap: 'round',
          filter: selected ? 'drop-shadow(0 0 3px rgba(164,35,28,0.6))' : undefined,
        }}
        interactionWidth={28}
      />
      {/* Knots where string meets pins */}
      <circle cx={sourceX} cy={sourceY} r={5} fill={stroke} pointerEvents="none" />
      <circle
        cx={sourceX}
        cy={sourceY}
        r={7}
        fill="none"
        stroke="rgba(0,0,0,0.25)"
        strokeWidth={1}
        pointerEvents="none"
      />
      <circle cx={targetX} cy={targetY} r={5} fill={stroke} pointerEvents="none" />
      <circle
        cx={targetX}
        cy={targetY}
        r={7}
        fill="none"
        stroke="rgba(0,0,0,0.25)"
        strokeWidth={1}
        pointerEvents="none"
      />
    </g>
  );
}
