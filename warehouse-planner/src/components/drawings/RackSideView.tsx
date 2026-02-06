import { forwardRef } from 'react';
import type { RackType, PalletConfig, Unit } from '../../types';
import { BEAM_HEIGHT, BASE_PLATE_HEIGHT, UPRIGHT_WIDTH, CLEARANCE_ABOVE_PALLET, calcRackHeight } from '../../types';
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
  { rackType, pallet, unit, width = 350, height = 420 },
  ref
) {
  const padding = 55;
  const drawW = width - 2 * padding;
  const drawH = height - 2 * padding;

  const rackDepth = rackType.rackDepth;
  const levels = rackType.levels;
  const levelHeight = pallet.height + BEAM_HEIGHT + CLEARANCE_ABOVE_PALLET;
  const totalRackHeight = calcRackHeight(levels, pallet.height);
  const uprightSection = UPRIGHT_WIDTH * 0.6; // upright section depth visible from side

  const scaleX = drawW / (rackDepth + 150);
  const scaleY = drawH / (totalRackHeight + 200);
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
        stroke="#1e293b" strokeWidth={2}
      />
      {Array.from({ length: Math.ceil((rackDepth * sc + 30) / 6) }).map((_, i) => (
        <line
          key={i}
          x1={ox - 15 + i * 6} y1={oy + 1}
          x2={ox - 15 + i * 6 - 5} y2={oy + 6}
          stroke="#64748b" strokeWidth={0.5}
        />
      ))}

      {/* Base plates */}
      <rect x={ox} y={toY(BASE_PLATE_HEIGHT)} width={uprightSection * sc} height={BASE_PLATE_HEIGHT * sc}
        fill="#78716c" stroke="#1e293b" strokeWidth={0.8} />
      <rect x={ox + (rackDepth - uprightSection) * sc} y={toY(BASE_PLATE_HEIGHT)} width={uprightSection * sc} height={BASE_PLATE_HEIGHT * sc}
        fill="#78716c" stroke="#1e293b" strokeWidth={0.8} />

      {/* Uprights (front and back from side view) */}
      <rect x={ox} y={toY(totalRackHeight)} width={uprightSection * sc} height={(totalRackHeight - BASE_PLATE_HEIGHT) * sc}
        fill="#e2e8f0" stroke="#1e293b" strokeWidth={1} />
      <rect x={ox + (rackDepth - uprightSection) * sc} y={toY(totalRackHeight)} width={uprightSection * sc} height={(totalRackHeight - BASE_PLATE_HEIGHT) * sc}
        fill="#e2e8f0" stroke="#1e293b" strokeWidth={1} />

      {/* Diagonal bracing (X-pattern between front and back uprights) */}
      {Array.from({ length: levels }).map((_, i) => {
        const y1mm = BASE_PLATE_HEIGHT + i * levelHeight;
        const y2mm = BASE_PLATE_HEIGHT + (i + 1) * levelHeight;
        const midY = (y1mm + y2mm) / 2;
        return (
          <g key={`brace-${i}`}>
            <line
              x1={ox + uprightSection * sc} y1={toY(y1mm)}
              x2={ox + (rackDepth - uprightSection) * sc} y2={toY(midY)}
              stroke="#94a3b8" strokeWidth={0.5}
            />
            <line
              x1={ox + (rackDepth - uprightSection) * sc} y1={toY(y1mm)}
              x2={ox + uprightSection * sc} y2={toY(midY)}
              stroke="#94a3b8" strokeWidth={0.5}
            />
            <line
              x1={ox + uprightSection * sc} y1={toY(midY)}
              x2={ox + (rackDepth - uprightSection) * sc} y2={toY(y2mm)}
              stroke="#94a3b8" strokeWidth={0.5}
            />
            <line
              x1={ox + (rackDepth - uprightSection) * sc} y1={toY(midY)}
              x2={ox + uprightSection * sc} y2={toY(y2mm)}
              stroke="#94a3b8" strokeWidth={0.5}
            />
            {/* Horizontal tie at mid-height */}
            <line
              x1={ox + uprightSection * sc} y1={toY(midY)}
              x2={ox + (rackDepth - uprightSection) * sc} y2={toY(midY)}
              stroke="#94a3b8" strokeWidth={0.3} strokeDasharray="3,2"
            />
          </g>
        );
      })}

      {/* Beams and pallets for each level */}
      {Array.from({ length: levels }).map((_, levelIdx) => {
        const beamBottom = BASE_PLATE_HEIGHT + (levelIdx + 1) * levelHeight - BEAM_HEIGHT - CLEARANCE_ABOVE_PALLET;
        const beamTop = beamBottom + BEAM_HEIGHT;
        return (
          <g key={`beam-${levelIdx}`}>
            {/* Beam (full depth, shown as horizontal bar) */}
            <rect
              x={ox} y={toY(beamTop)}
              width={rackDepth * sc} height={BEAM_HEIGHT * sc}
              fill="#fef3c7" stroke="#d97706" strokeWidth={0.6}
            />
            {/* Pallet sitting on beam (side view - shows depth) */}
            <rect
              x={ox + rackDepth * sc * 0.05}
              y={toY(beamTop + pallet.height)}
              width={rackDepth * sc * 0.9}
              height={pallet.height * sc}
              fill="#dbeafe" stroke="#2563eb" strokeWidth={0.4}
            />
            {/* Pallet stopper (back) */}
            <line
              x1={ox + (rackDepth - uprightSection * 0.5) * sc}
              y1={toY(beamTop)}
              x2={ox + (rackDepth - uprightSection * 0.5) * sc}
              y2={toY(beamTop + pallet.height * 0.4)}
              stroke="#dc2626" strokeWidth={1.2}
            />
            <text
              x={ox + rackDepth * sc + 6}
              y={toY(beamTop + pallet.height / 2) + 3}
              fontSize="6" fontFamily="Courier New, monospace" fill="#64748b"
            >
              L{levelIdx + 1}
            </text>
          </g>
        );
      })}

      {/* Dimension: Rack Depth (bottom) */}
      <DimensionLine
        x1={ox} y1={oy}
        x2={ox + rackDepth * sc} y2={oy}
        label={`${formatDimension(rackDepth, unit)} ${unit}`}
        offset={18}
        side="bottom"
        fontSize={8}
      />

      {/* Dimension: Total Height (right side) */}
      <DimensionLine
        x1={ox + rackDepth * sc} y1={oy}
        x2={ox + rackDepth * sc} y2={toY(totalRackHeight)}
        label={`${formatDimension(totalRackHeight, unit)} ${unit}`}
        offset={26}
        side="right"
        fontSize={8}
      />

      {/* Upright height label */}
      <text
        x={ox + rackDepth * sc / 2}
        y={toY(totalRackHeight) - 6}
        textAnchor="middle" fontSize="7" fontFamily="Courier New, monospace" fill="#64748b"
      >
        Upright Ht: {formatDimension(totalRackHeight, unit)} {unit}
      </text>

      {/* Pallet stopper label */}
      <text
        x={ox + rackDepth * sc * 0.85}
        y={toY(totalRackHeight) - 6 + 10}
        textAnchor="middle" fontSize="5" fontFamily="Courier New, monospace" fill="#dc2626"
      >
        Pallet stopper
      </text>
    </svg>
  );
});
