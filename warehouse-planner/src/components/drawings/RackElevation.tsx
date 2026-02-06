import { forwardRef } from 'react';
import type { RackType, PalletConfig, Unit } from '../../types';
import { BEAM_HEIGHT, BASE_PLATE_HEIGHT, UPRIGHT_WIDTH, CLEARANCE_ABOVE_PALLET, calcRackHeight } from '../../types';
import { formatDimension } from '../../utils/geometry';
import { DimensionLine } from './DimensionLine';

interface Props {
  rackType: RackType;
  pallet: PalletConfig;
  unit: Unit;
  loadCapacity: number;
  warehouseHeight: number;
  width?: number;
  height?: number;
}

export const RackElevation = forwardRef<SVGSVGElement, Props>(function RackElevation(
  { rackType, pallet, unit, loadCapacity, warehouseHeight, width = 600, height = 420 },
  ref
) {
  const padding = 65;
  const drawW = width - 2 * padding;
  const drawH = height - 2 * padding;

  const bayWidth = rackType.bayWidth;
  const levels = rackType.levels;
  const palletsPerLevel = Math.floor(bayWidth / pallet.width);
  const levelHeight = pallet.height + BEAM_HEIGHT + CLEARANCE_ABOVE_PALLET;
  const totalRackHeight = calcRackHeight(levels, pallet.height);

  // Scale to fit drawing area
  const scaleX = drawW / (bayWidth + 300);
  const scaleY = drawH / (Math.max(totalRackHeight, warehouseHeight) + 200);
  const sc = Math.min(scaleX, scaleY);

  const ox = padding + (drawW - bayWidth * sc) / 2;
  const oy = padding + drawH; // floor line

  const toY = (mmFromFloor: number) => oy - mmFromFloor * sc;
  const uprightW = UPRIGHT_WIDTH * sc;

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
      <text x={width / 2} y={14} textAnchor="middle" fontSize="11" fontFamily="Courier New, monospace" fontWeight="bold" fill="#1e293b">
        FRONT ELEVATION - TYPE {rackType.name} RACK
      </text>
      <text x={width / 2} y={26} textAnchor="middle" fontSize="8" fontFamily="Courier New, monospace" fill="#64748b">
        {palletsPerLevel} Pallets/Level x {levels} Levels = {palletsPerLevel * levels} Pallets
      </text>

      {/* Warehouse height reference line (dashed) */}
      <line
        x1={ox - 30} y1={toY(warehouseHeight)}
        x2={ox + bayWidth * sc + 30} y2={toY(warehouseHeight)}
        stroke="#94a3b8" strokeWidth={0.5} strokeDasharray="6,3"
      />
      <text
        x={ox + bayWidth * sc + 35} y={toY(warehouseHeight) + 3}
        fontSize="6" fontFamily="Courier New, monospace" fill="#94a3b8"
      >
        Ceiling ({formatDimension(warehouseHeight, unit)})
      </text>

      {/* Floor line with ground hatching */}
      <line
        x1={ox - 25} y1={oy}
        x2={ox + bayWidth * sc + 25} y2={oy}
        stroke="#1e293b" strokeWidth={2}
      />
      {Array.from({ length: Math.ceil((bayWidth * sc + 50) / 7) }).map((_, i) => (
        <line
          key={i}
          x1={ox - 25 + i * 7}
          y1={oy + 1}
          x2={ox - 25 + i * 7 - 5}
          y2={oy + 6}
          stroke="#64748b"
          strokeWidth={0.5}
        />
      ))}

      {/* Base plates */}
      <rect x={ox} y={toY(BASE_PLATE_HEIGHT)} width={uprightW} height={BASE_PLATE_HEIGHT * sc}
        fill="#78716c" stroke="#1e293b" strokeWidth={0.8} />
      <rect x={ox + bayWidth * sc - uprightW} y={toY(BASE_PLATE_HEIGHT)} width={uprightW} height={BASE_PLATE_HEIGHT * sc}
        fill="#78716c" stroke="#1e293b" strokeWidth={0.8} />

      {/* Left upright column */}
      <rect
        x={ox} y={toY(totalRackHeight)}
        width={uprightW} height={(totalRackHeight - BASE_PLATE_HEIGHT) * sc}
        fill="#e2e8f0" stroke="#1e293b" strokeWidth={1.2}
      />
      {/* Right upright column */}
      <rect
        x={ox + bayWidth * sc - uprightW} y={toY(totalRackHeight)}
        width={uprightW} height={(totalRackHeight - BASE_PLATE_HEIGHT) * sc}
        fill="#e2e8f0" stroke="#1e293b" strokeWidth={1.2}
      />

      {/* Diagonal bracing on uprights */}
      {Array.from({ length: levels }).map((_, i) => {
        const yBot = BASE_PLATE_HEIGHT + i * levelHeight;
        const yTop = BASE_PLATE_HEIGHT + (i + 1) * levelHeight;
        const midY = (yBot + yTop) / 2;
        return (
          <g key={`brace-${i}`}>
            {/* Left X-brace */}
            <line x1={ox + 2} y1={toY(yBot)} x2={ox + uprightW - 2} y2={toY(midY)} stroke="#94a3b8" strokeWidth={0.5} />
            <line x1={ox + uprightW - 2} y1={toY(yBot)} x2={ox + 2} y2={toY(midY)} stroke="#94a3b8" strokeWidth={0.5} />
            <line x1={ox + 2} y1={toY(midY)} x2={ox + uprightW - 2} y2={toY(yTop)} stroke="#94a3b8" strokeWidth={0.5} />
            <line x1={ox + uprightW - 2} y1={toY(midY)} x2={ox + 2} y2={toY(yTop)} stroke="#94a3b8" strokeWidth={0.5} />
            {/* Right X-brace */}
            <line x1={ox + bayWidth * sc - uprightW + 2} y1={toY(yBot)} x2={ox + bayWidth * sc - 2} y2={toY(midY)} stroke="#94a3b8" strokeWidth={0.5} />
            <line x1={ox + bayWidth * sc - 2} y1={toY(yBot)} x2={ox + bayWidth * sc - uprightW + 2} y2={toY(midY)} stroke="#94a3b8" strokeWidth={0.5} />
            <line x1={ox + bayWidth * sc - uprightW + 2} y1={toY(midY)} x2={ox + bayWidth * sc - 2} y2={toY(yTop)} stroke="#94a3b8" strokeWidth={0.5} />
            <line x1={ox + bayWidth * sc - 2} y1={toY(midY)} x2={ox + bayWidth * sc - uprightW + 2} y2={toY(yTop)} stroke="#94a3b8" strokeWidth={0.5} />
          </g>
        );
      })}

      {/* Beams and pallets for each level */}
      {Array.from({ length: levels }).map((_, levelIdx) => {
        const beamBottom = BASE_PLATE_HEIGHT + (levelIdx + 1) * levelHeight - BEAM_HEIGHT - CLEARANCE_ABOVE_PALLET;
        const beamTop = beamBottom + BEAM_HEIGHT;
        // Pallet sits on top of beam
        const palletBottom = beamTop;

        return (
          <g key={`level-${levelIdx}`}>
            {/* Beam pair (two horizontal I-beam bars) */}
            <rect
              x={ox + uprightW} y={toY(beamTop)}
              width={bayWidth * sc - 2 * uprightW} height={BEAM_HEIGHT * sc}
              fill="#fef3c7" stroke="#d97706" strokeWidth={0.8}
            />
            {/* Beam center line */}
            <line
              x1={ox + uprightW} y1={toY(beamBottom + BEAM_HEIGHT / 2)}
              x2={ox + bayWidth * sc - uprightW} y2={toY(beamBottom + BEAM_HEIGHT / 2)}
              stroke="#d97706" strokeWidth={0.3} strokeDasharray="2,1"
            />

            {/* Pallets sitting on this beam */}
            {Array.from({ length: palletsPerLevel }).map((_, palletIdx) => {
              const spacing = (bayWidth - 2 * UPRIGHT_WIDTH - palletsPerLevel * pallet.width) / (palletsPerLevel + 1);
              const palletX = UPRIGHT_WIDTH + spacing + palletIdx * (pallet.width + spacing);
              const pw = pallet.width * sc;
              const ph = pallet.height * sc;

              return (
                <g key={`pallet-${levelIdx}-${palletIdx}`}>
                  {/* Pallet deck (bottom boards) */}
                  <rect
                    x={ox + palletX * sc} y={toY(palletBottom + pallet.height)}
                    width={pw} height={ph}
                    fill="#dbeafe" stroke="#2563eb" strokeWidth={0.6}
                  />
                  {/* Pallet deck boards (3 horizontal lines) */}
                  <line
                    x1={ox + palletX * sc} y1={toY(palletBottom + pallet.height * 0.15)}
                    x2={ox + palletX * sc + pw} y2={toY(palletBottom + pallet.height * 0.15)}
                    stroke="#2563eb" strokeWidth={0.3}
                  />
                  <line
                    x1={ox + palletX * sc} y1={toY(palletBottom + pallet.height * 0.85)}
                    x2={ox + palletX * sc + pw} y2={toY(palletBottom + pallet.height * 0.85)}
                    stroke="#2563eb" strokeWidth={0.3}
                  />
                  {/* Load box on pallet */}
                  <rect
                    x={ox + palletX * sc + pw * 0.08}
                    y={toY(palletBottom + pallet.height * 0.85)}
                    width={pw * 0.84}
                    height={pallet.height * 0.65 * sc}
                    fill="#bfdbfe" stroke="#3b82f6" strokeWidth={0.4} rx={1}
                  />
                </g>
              );
            })}

            {/* Level label */}
            <text
              x={ox + bayWidth * sc + 8}
              y={toY(palletBottom + pallet.height / 2) + 3}
              fontSize="7" fontFamily="Courier New, monospace" fill="#64748b"
            >
              L{levelIdx + 1}
            </text>
          </g>
        );
      })}

      {/* Load capacity label at top */}
      <text
        x={ox + bayWidth * sc / 2}
        y={toY(totalRackHeight) - 6}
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
        x1={ox} y1={oy}
        x2={ox + bayWidth * sc} y2={oy}
        label={`${formatDimension(bayWidth, unit)} ${unit}`}
        offset={20}
        side="bottom"
        fontSize={8}
      />

      {/* Dimension: Total Rack Height (right side) */}
      <DimensionLine
        x1={ox + bayWidth * sc} y1={oy}
        x2={ox + bayWidth * sc} y2={toY(totalRackHeight)}
        label={`Ht: ${formatDimension(totalRackHeight, unit)} ${unit}`}
        offset={30}
        side="right"
        fontSize={8}
      />

      {/* Level height dimensions (left side) - show just first level */}
      <DimensionLine
        x1={ox} y1={toY(BASE_PLATE_HEIGHT)}
        x2={ox} y2={toY(BASE_PLATE_HEIGHT + levelHeight)}
        label={`${formatDimension(levelHeight, unit)}`}
        offset={22}
        side="left"
        fontSize={7}
        color="#64748b"
      />

      {/* Pallet height annotation on first level */}
      {palletsPerLevel > 0 && (
        <text
          x={ox - 10}
          y={toY(BASE_PLATE_HEIGHT + levelHeight / 2) + 3}
          textAnchor="end" fontSize="6" fontFamily="Courier New, monospace" fill="#94a3b8"
        >
          Level Ht
        </text>
      )}
    </svg>
  );
});
