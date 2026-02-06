/**
 * CAD-style dimension line with arrows and text
 */
interface DimensionLineProps {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  offset?: number;
  side?: 'top' | 'bottom' | 'left' | 'right';
  fontSize?: number;
  color?: string;
}

export function DimensionLine({
  x1, y1, x2, y2,
  label,
  offset = 20,
  side = 'top',
  fontSize = 10,
  color = '#333',
}: DimensionLineProps) {
  const isHorizontal = Math.abs(y2 - y1) < Math.abs(x2 - x1);
  const arrowSize = 4;

  let ox1: number, oy1: number, ox2: number, oy2: number;
  let textX: number, textY: number;
  let textAnchor: 'middle' | 'start' | 'end' = 'middle';
  let textRotation = 0;

  if (isHorizontal) {
    const dir = side === 'top' ? -1 : 1;
    ox1 = x1;
    oy1 = y1 + offset * dir;
    ox2 = x2;
    oy2 = y2 + offset * dir;
    textX = (ox1 + ox2) / 2;
    textY = oy1 + (dir < 0 ? -4 : fontSize + 2);
  } else {
    const dir = side === 'left' ? -1 : 1;
    ox1 = x1 + offset * dir;
    oy1 = y1;
    ox2 = x2 + offset * dir;
    oy2 = y2;
    textX = ox1 + (dir > 0 ? 4 : -4);
    textY = (oy1 + oy2) / 2;
    textAnchor = dir > 0 ? 'start' : 'end';
    textRotation = -90;
  }

  return (
    <g className="dimension-line" stroke={color} fill={color}>
      {/* Extension lines */}
      <line
        x1={x1} y1={y1}
        x2={ox1} y2={oy1}
        strokeWidth={0.3}
        strokeDasharray="2,2"
      />
      <line
        x1={x2} y1={y2}
        x2={ox2} y2={oy2}
        strokeWidth={0.3}
        strokeDasharray="2,2"
      />

      {/* Dimension line */}
      <line
        x1={ox1} y1={oy1}
        x2={ox2} y2={oy2}
        strokeWidth={0.5}
      />

      {/* Arrows */}
      {isHorizontal ? (
        <>
          <polygon
            points={`${ox1},${oy1} ${ox1 + arrowSize},${oy1 - arrowSize / 2} ${ox1 + arrowSize},${oy1 + arrowSize / 2}`}
          />
          <polygon
            points={`${ox2},${oy2} ${ox2 - arrowSize},${oy2 - arrowSize / 2} ${ox2 - arrowSize},${oy2 + arrowSize / 2}`}
          />
        </>
      ) : (
        <>
          <polygon
            points={`${ox1},${oy1} ${ox1 - arrowSize / 2},${oy1 + arrowSize} ${ox1 + arrowSize / 2},${oy1 + arrowSize}`}
          />
          <polygon
            points={`${ox2},${oy2} ${ox2 - arrowSize / 2},${oy2 - arrowSize} ${ox2 + arrowSize / 2},${oy2 - arrowSize}`}
          />
        </>
      )}

      {/* Label */}
      <text
        x={textX}
        y={textY}
        fontSize={fontSize}
        fontFamily="Courier New, monospace"
        textAnchor={textAnchor}
        transform={textRotation !== 0 ? `rotate(${textRotation}, ${textX}, ${textY})` : undefined}
        stroke="none"
        fill={color}
      >
        {label}
      </text>
    </g>
  );
}
