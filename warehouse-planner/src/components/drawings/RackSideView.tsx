import { forwardRef } from 'react';
import type { RackType, PalletConfig, Unit } from '../../types';
import { formatDimension } from '../../utils/geometry';
import { DimensionLine } from './DimensionLine';

interface Props {
  rackType: RackType;
  pallet: PalletConfig;
  unit: Unit;
  width?: number;
  height?: number;
}

export const RackSideView = forwardRef<SVGSVGElement, Props>(function RackSideView(
  { rackType, pallet, unit, width = 300, height = 350 },
  ref
) {
  const padding = 55;
  const drawW = width - 2 * padding;
  const drawH = height - 2 * padding;

  const rackDepth = rackType.rackDepth;
  const levels = rackType.levels;
  const beamHeight = 100;
  const basePlateHeight = 50;
  const uprightWidth = 80;
  const levelHeight = pallet.height + 200;
  const totalRackHeight = basePlateHeight + levels * levelHeight + beamHeight;

  const scaleX = drawW / (rackDepth + 150);
  const scaleY = drawH / (totalRackHeight + 100);
  const sc = Math.min(scaleX, scaleY);

  const ox = padding + (drawW - rackDepth * sc) / 2;
  const oy = padding + drawH;

  const toY = (mmFromFloor: number) => oy - mmFromFloor * sc;

  return (
    <svg
      ref={ref}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      xmlns="http://www.w3.org/2000/svg"
      className="cad-drawing"
      style={{ background: 'white' }}
    >
      {/* Title */}
      <text x={width / 2} y={16} textAnchor="middle" fontSize="11" fontFamily="Courier New, monospace" fontWeight="bold" fill="#1e293b">
        SIDE VIEW - TYPE {rackType.name}
      </text>

      {/* Floor line */}
      <line
        x1={ox - 15} y1={oy}
        x2={ox + rackDepth * sc + 15} y2={oy}
        stroke="#1e293b" strokeWidth={1.5}
      />
      {/* Ground hatching */}
      {Array.from({ length: Math.ceil((rackDepth * sc + 30) / 6) }).map((_, i) => (
        <line
          key={i}
          x1={ox - 15 + i * 6}
          y1={oy}
          x2={ox - 15 + i * 6 - 5}
          y2={oy + 5}
          stroke="#64748b"
          strokeWidth={0.5}
        />
      ))}

      {/* Base plates */}
      <rect
        x={ox}
        y={toY(basePlateHeight)}
        width={uprightWidth * sc * 0.8}
        height={basePlateHeight * sc}
        fill="#64748b"
        stroke="#1e293b"
        strokeWidth={0.8}
      />
      <rect
        x={ox + (rackDepth - uprightWidth * 0.8) * sc}
        y={toY(basePlateHeight)}
        width={uprightWidth * sc * 0.8}
        height={basePlateHeight * sc}
        fill="#64748b"
        stroke="#1e293b"
        strokeWidth={0.8}
      />

      {/* Uprights (2 columns in side view) */}
      <rect
        x={ox}
        y={toY(totalRackHeight)}
        width={uprightWidth * sc * 0.5}
        height={(totalRackHeight - basePlateHeight) * sc}
        fill="none"
        stroke="#1e293b"
        strokeWidth={1}
      />
      <rect
        x={ox + (rackDepth - uprightWidth * 0.5) * sc}
        y={toY(totalRackHeight)}
        width={uprightWidth * sc * 0.5}
        height={(totalRackHeight - basePlateHeight) * sc}
        fill="none"
        stroke="#1e293b"
        strokeWidth={1}
      />

      {/* Diagonal bracing (X-pattern between uprights) */}
      {Array.from({ length: levels }).map((_, i) => {
        const y1mm = basePlateHeight + i * levelHeight;
        const y2mm = basePlateHeight + (i + 1) * levelHeight;
        return (
          <g key={`brace-${i}`}>
            <line
              x1={ox + uprightWidth * sc * 0.5}
              y1={toY(y1mm)}
              x2={ox + (rackDepth - uprightWidth * 0.5) * sc}
              y2={toY(y2mm)}
              stroke="#94a3b8"
              strokeWidth={0.6}
            />
            <line
              x1={ox + (rackDepth - uprightWidth * 0.5) * sc}
              y1={toY(y1mm)}
              x2={ox + uprightWidth * sc * 0.5}
              y2={toY(y2mm)}
              stroke="#94a3b8"
              strokeWidth={0.6}
            />
            {/* Horizontal tie */}
            <line
              x1={ox + uprightWidth * sc * 0.5}
              y1={toY((y1mm + y2mm) / 2)}
              x2={ox + (rackDepth - uprightWidth * 0.5) * sc}
              y2={toY((y1mm + y2mm) / 2)}
              stroke="#94a3b8"
              strokeWidth={0.3}
              strokeDasharray="3,2"
            />
          </g>
        );
      })}

      {/* Beams (shown as short horizontal bars in side view) */}
      {Array.from({ length: levels }).map((_, levelIdx) => {
        const beamY = basePlateHeight + (levelIdx + 1) * levelHeight;
        return (
          <g key={`beam-${levelIdx}`}>
            <rect
              x={ox}
              y={toY(beamY)}
              width={rackDepth * sc}
              height={beamHeight * sc}
              fill="#f59e0b11"
              stroke="#b45309"
              strokeWidth={0.6}
            />
            {/* Pallet on beam (shown from side) */}
            <rect
              x={ox + rackDepth * sc * 0.1}
              y={toY(beamY + pallet.depth * 0.1 + pallet.height * 0.5)}
              width={rackDepth * sc * 0.8}
              height={pallet.height * sc * 0.4}
              fill="#dbeafe"
              stroke="#2563eb"
              strokeWidth={0.4}
            />
          </g>
        );
      })}

      {/* Pallet stopper indicators */}
      {Array.from({ length: levels }).map((_, levelIdx) => {
        const beamY = basePlateHeight + (levelIdx + 1) * levelHeight;
        return (
          <line
            key={`stopper-${levelIdx}`}
            x1={ox + (rackDepth - uprightWidth * 0.3) * sc}
            y1={toY(beamY + beamHeight)}
            x2={ox + (rackDepth - uprightWidth * 0.3) * sc}
            y2={toY(beamY + beamHeight + pallet.height * 0.3)}
            stroke="#dc2626"
            strokeWidth={1}
          />
        );
      })}

      {/* Dimension: Rack Depth (bottom) */}
      <DimensionLine
        x1={ox}
        y1={oy}
        x2={ox + rackDepth * sc}
        y2={oy}
        label={`${formatDimension(rackDepth, unit)} ${unit}`}
        offset={18}
        side="bottom"
        fontSize={8}
      />

      {/* Dimension: Total Height (right side) */}
      <DimensionLine
        x1={ox + rackDepth * sc}
        y1={oy}
        x2={ox + rackDepth * sc}
        y2={toY(totalRackHeight)}
        label={`${formatDimension(totalRackHeight, unit)} ${unit}`}
        offset={22}
        side="right"
        fontSize={8}
      />

      {/* Labels */}
      <text
        x={ox + rackDepth * sc / 2}
        y={toY(totalRackHeight) - 6}
        textAnchor="middle"
        fontSize="7"
        fontFamily="Courier New, monospace"
        fill="#64748b"
      >
        Upright Ht: {formatDimension(totalRackHeight, unit)} {unit}
      </text>
    </svg>
  );
});
