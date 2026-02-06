import { forwardRef } from 'react';
import type { RackType, PalletConfig, Unit } from '../../types';
import { formatDimension } from '../../utils/geometry';
import { DimensionLine } from './DimensionLine';

interface Props {
  rackType: RackType;
  pallet: PalletConfig;
  unit: Unit;
  loadCapacity: number;
  width?: number;
  height?: number;
}

export const RackElevation = forwardRef<SVGSVGElement, Props>(function RackElevation(
  { rackType, pallet, unit, loadCapacity, width = 500, height = 350 },
  ref
) {
  const padding = 60;
  const drawW = width - 2 * padding;
  const drawH = height - 2 * padding;

  // Rack geometry
  const bayWidth = rackType.bayWidth;
  const levels = rackType.levels;
  const palletsPerLevel = Math.floor(bayWidth / pallet.width);
  const beamHeight = 100; // mm - beam thickness
  const basePlateHeight = 50; // mm
  const uprightWidth = 80; // mm
  const levelHeight = pallet.height + 200; // pallet height + clearance
  const totalRackHeight = basePlateHeight + levels * levelHeight + beamHeight;

  // Scale to fit
  const scaleX = drawW / (bayWidth + 200);
  const scaleY = drawH / (totalRackHeight + 100);
  const sc = Math.min(scaleX, scaleY);

  const ox = padding + (drawW - bayWidth * sc) / 2;
  const oy = padding + drawH;
  // Drawing from bottom-up (floor at oy)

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
        FRONT ELEVATION - TYPE {rackType.name} RACK
      </text>
      <text x={width / 2} y={28} textAnchor="middle" fontSize="8" fontFamily="Courier New, monospace" fill="#64748b">
        {palletsPerLevel} Pallets/Level x {levels} Levels = {palletsPerLevel * levels} Pallets | {loadCapacity} KGS UDL per Level
      </text>

      {/* Floor line */}
      <line
        x1={ox - 20} y1={oy}
        x2={ox + bayWidth * sc + 20} y2={oy}
        stroke="#1e293b" strokeWidth={1.5}
      />
      {/* Ground hatching */}
      {Array.from({ length: Math.ceil((bayWidth * sc + 40) / 8) }).map((_, i) => (
        <line
          key={i}
          x1={ox - 20 + i * 8}
          y1={oy}
          x2={ox - 20 + i * 8 - 6}
          y2={oy + 6}
          stroke="#64748b"
          strokeWidth={0.5}
        />
      ))}

      {/* Base plates */}
      <rect
        x={ox}
        y={toY(basePlateHeight)}
        width={uprightWidth * sc}
        height={basePlateHeight * sc}
        fill="#64748b"
        stroke="#1e293b"
        strokeWidth={0.8}
      />
      <rect
        x={ox + (bayWidth - uprightWidth) * sc}
        y={toY(basePlateHeight)}
        width={uprightWidth * sc}
        height={basePlateHeight * sc}
        fill="#64748b"
        stroke="#1e293b"
        strokeWidth={0.8}
      />

      {/* Uprights (vertical columns) */}
      <rect
        x={ox}
        y={toY(totalRackHeight)}
        width={uprightWidth * sc}
        height={(totalRackHeight - basePlateHeight) * sc}
        fill="none"
        stroke="#1e293b"
        strokeWidth={1.2}
      />
      <rect
        x={ox + (bayWidth - uprightWidth) * sc}
        y={toY(totalRackHeight)}
        width={uprightWidth * sc}
        height={(totalRackHeight - basePlateHeight) * sc}
        fill="none"
        stroke="#1e293b"
        strokeWidth={1.2}
      />

      {/* Diagonal bracing on uprights */}
      {Array.from({ length: levels }).map((_, i) => {
        const y1 = basePlateHeight + i * levelHeight;
        const y2 = basePlateHeight + (i + 1) * levelHeight;
        return (
          <g key={`brace-${i}`}>
            {/* Left upright bracing */}
            <line
              x1={ox + uprightWidth * sc * 0.2}
              y1={toY(y1)}
              x2={ox + uprightWidth * sc * 0.8}
              y2={toY(y2)}
              stroke="#94a3b8"
              strokeWidth={0.4}
            />
            <line
              x1={ox + uprightWidth * sc * 0.8}
              y1={toY(y1)}
              x2={ox + uprightWidth * sc * 0.2}
              y2={toY(y2)}
              stroke="#94a3b8"
              strokeWidth={0.4}
            />
            {/* Right upright bracing */}
            <line
              x1={ox + (bayWidth - uprightWidth) * sc + uprightWidth * sc * 0.2}
              y1={toY(y1)}
              x2={ox + (bayWidth - uprightWidth) * sc + uprightWidth * sc * 0.8}
              y2={toY(y2)}
              stroke="#94a3b8"
              strokeWidth={0.4}
            />
            <line
              x1={ox + (bayWidth - uprightWidth) * sc + uprightWidth * sc * 0.8}
              y1={toY(y1)}
              x2={ox + (bayWidth - uprightWidth) * sc + uprightWidth * sc * 0.2}
              y2={toY(y2)}
              stroke="#94a3b8"
              strokeWidth={0.4}
            />
          </g>
        );
      })}

      {/* Beams and pallets for each level */}
      {Array.from({ length: levels }).map((_, levelIdx) => {
        const beamY = basePlateHeight + (levelIdx + 1) * levelHeight;
        const palletY = beamY + beamHeight;

        return (
          <g key={`level-${levelIdx}`}>
            {/* Beam (horizontal bar) */}
            <rect
              x={ox + uprightWidth * sc}
              y={toY(beamY)}
              width={(bayWidth - 2 * uprightWidth) * sc}
              height={beamHeight * sc}
              fill="#f59e0b22"
              stroke="#b45309"
              strokeWidth={0.8}
            />
            {/* Beam label */}
            <text
              x={ox + bayWidth * sc / 2}
              y={toY(beamY) + beamHeight * sc / 2 + 3}
              textAnchor="middle"
              fontSize="6"
              fontFamily="Courier New, monospace"
              fill="#92400e"
            >
              BEAM L{levelIdx + 1}
            </text>

            {/* Pallets on this level */}
            {Array.from({ length: palletsPerLevel }).map((_, palletIdx) => {
              const palletX = uprightWidth + palletIdx * pallet.width + (bayWidth - 2 * uprightWidth - palletsPerLevel * pallet.width) / 2;
              const pw = pallet.width * sc * 0.9;
              const ph = pallet.height * sc * 0.7;

              return (
                <g key={`pallet-${levelIdx}-${palletIdx}`}>
                  {/* Pallet base (wooden slats) */}
                  <rect
                    x={ox + palletX * sc + pallet.width * sc * 0.05}
                    y={toY(palletY + pallet.height * 0.7) + 1}
                    width={pw}
                    height={ph}
                    fill="#dbeafe"
                    stroke="#2563eb"
                    strokeWidth={0.5}
                  />
                  {/* Load indication */}
                  <rect
                    x={ox + palletX * sc + pallet.width * sc * 0.1}
                    y={toY(palletY + pallet.height * 0.7) + 1 + ph * 0.1}
                    width={pw * 0.8}
                    height={ph * 0.6}
                    fill="#bfdbfe"
                    stroke="#3b82f6"
                    strokeWidth={0.3}
                    rx={1}
                  />
                </g>
              );
            })}
          </g>
        );
      })}

      {/* Load capacity label */}
      <text
        x={ox + bayWidth * sc / 2}
        y={toY(totalRackHeight) - 8}
        textAnchor="middle"
        fontSize="8"
        fontFamily="Courier New, monospace"
        fill="#dc2626"
        fontWeight="bold"
      >
        {loadCapacity} KGS UDL PER LEVEL
      </text>

      {/* Dimension: Bay Width (bottom) */}
      <DimensionLine
        x1={ox}
        y1={oy}
        x2={ox + bayWidth * sc}
        y2={oy}
        label={`${formatDimension(bayWidth, unit)} ${unit}`}
        offset={18}
        side="bottom"
        fontSize={8}
      />

      {/* Dimension: Total Height (right side) */}
      <DimensionLine
        x1={ox + bayWidth * sc}
        y1={oy}
        x2={ox + bayWidth * sc}
        y2={toY(totalRackHeight)}
        label={`${formatDimension(totalRackHeight, unit)} ${unit}`}
        offset={25}
        side="right"
        fontSize={8}
      />

      {/* Level height dimensions (left side) */}
      {Array.from({ length: levels }).map((_, i) => {
        const y1mm = basePlateHeight + i * levelHeight;
        const y2mm = basePlateHeight + (i + 1) * levelHeight;
        return (
          <DimensionLine
            key={`lvl-dim-${i}`}
            x1={ox}
            y1={toY(y1mm)}
            x2={ox}
            y2={toY(y2mm)}
            label={`${formatDimension(levelHeight, unit)}`}
            offset={18 + i * 3}
            side="left"
            fontSize={6}
            color="#64748b"
          />
        );
      })}
    </svg>
  );
});
