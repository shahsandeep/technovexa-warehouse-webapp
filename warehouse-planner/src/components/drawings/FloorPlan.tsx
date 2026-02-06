import { forwardRef } from 'react';
import type { WarehouseConfig, PalletConfig, RackType, RackPlacement, Gangway, EntryPoint } from '../../types';
import { formatDimension } from '../../utils/geometry';
import { DimensionLine } from './DimensionLine';

interface Props {
  warehouse: WarehouseConfig;
  pallet: PalletConfig;
  rackTypes: RackType[];
  placements: RackPlacement[];
  gangways: Gangway[];
  entryPoints: EntryPoint[];
  width?: number;
  height?: number;
}

export const FloorPlan = forwardRef<SVGSVGElement, Props>(function FloorPlan(
  { warehouse, pallet, rackTypes, placements, gangways, entryPoints, width = 900, height = 600 },
  ref
) {
  const padding = 80;
  const scaleX = (width - 2 * padding) / warehouse.length;
  const scaleY = (height - 2 * padding) / warehouse.width;
  const scale = Math.min(scaleX, scaleY);

  const wL = warehouse.length * scale;
  const wW = warehouse.width * scale;
  const ox = padding;
  const oy = padding;
  const unit = warehouse.unit;

  const getRackType = (id: string) => rackTypes.find((rt) => rt.id === id);

  // Detect aisles: find gaps between rack rows
  const aisleRegions: Array<{ y: number; height: number }> = [];
  if (placements.length > 0) {
    const sorted = [...placements]
      .map((p) => {
        const rt = getRackType(p.rackTypeId);
        return rt ? { y: p.y, bottom: p.y + rt.rackDepth } : null;
      })
      .filter((x): x is { y: number; bottom: number } => x !== null)
      .sort((a, b) => a.y - b.y);

    for (let i = 0; i < sorted.length - 1; i++) {
      const gap = sorted[i + 1].y - sorted[i].bottom;
      if (gap > 500) { // gaps bigger than 500mm are aisles
        aisleRegions.push({ y: sorted[i].bottom, height: gap });
      }
    }
  }

  // Number rack rows sequentially
  let rackRowCounter = 0;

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
      <defs>
        <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#94a3b8" strokeWidth="0.5" />
        </pattern>
        <pattern id="grid" width={1000 * scale} height={1000 * scale} patternUnits="userSpaceOnUse">
          <rect width={1000 * scale} height={1000 * scale} fill="none" stroke="#e5e7eb" strokeWidth="0.2" />
        </pattern>
      </defs>

      {/* Title */}
      <text x={width / 2} y={16} textAnchor="middle" fontSize="12" fontFamily="Courier New, monospace" fontWeight="bold" fill="#1e293b">
        WAREHOUSE GROUND PLAN - {warehouse.projectName.toUpperCase()}
      </text>
      <text x={width / 2} y={28} textAnchor="middle" fontSize="8" fontFamily="Courier New, monospace" fill="#64748b">
        {formatDimension(warehouse.length, unit)} x {formatDimension(warehouse.width, unit)} x {formatDimension(warehouse.height, unit)} {unit} | Scale 1:{Math.round(1 / scale)}
      </text>

      {/* Grid background */}
      <rect x={ox} y={oy} width={wL} height={wW} fill="url(#grid)" />

      {/* Warehouse boundary - thick walls */}
      <rect x={ox} y={oy} width={wL} height={wW} fill="#fafafa" stroke="#1e293b" strokeWidth={3} />
      {/* Double wall line (inner) */}
      <rect x={ox + 3} y={oy + 3} width={wL - 6} height={wW - 6} fill="none" stroke="#475569" strokeWidth={0.5} />

      {/* Aisle regions - highlight with label */}
      {aisleRegions.map((aisle, idx) => {
        const ay = oy + aisle.y * scale;
        const ah = aisle.height * scale;
        return (
          <g key={`aisle-${idx}`}>
            <rect
              x={ox + 4} y={ay}
              width={wL - 8} height={ah}
              fill="#f0fdf4" stroke="none"
            />
            {/* Aisle center line */}
            <line
              x1={ox + 8} y1={ay + ah / 2}
              x2={ox + wL - 8} y2={ay + ah / 2}
              stroke="#86efac" strokeWidth={0.5} strokeDasharray="8,4"
            />
            <text
              x={ox + wL / 2} y={ay + ah / 2 + 3}
              textAnchor="middle" fontSize="7" fontFamily="Courier New, monospace" fill="#16a34a" fontWeight="bold"
            >
              AISLE ({formatDimension(aisle.height, unit)} {unit})
            </text>
          </g>
        );
      })}

      {/* Gangways */}
      {gangways.map((g) => (
        <g key={g.id}>
          <rect
            x={ox + g.x * scale} y={oy + g.y * scale}
            width={g.width * scale} height={g.height * scale}
            fill="url(#hatch)" stroke="#94a3b8" strokeWidth={0.5} strokeDasharray="4,2"
          />
          <text
            x={ox + (g.x + g.width / 2) * scale} y={oy + (g.y + g.height / 2) * scale}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="8" fontFamily="Courier New, monospace" fill="#64748b"
            transform={`rotate(-90, ${ox + (g.x + g.width / 2) * scale}, ${oy + (g.y + g.height / 2) * scale})`}
          >
            {g.label}
          </text>
        </g>
      ))}

      {/* Entry points */}
      {entryPoints.map((ep) => {
        let ex: number, ey: number, ew: number, eh: number;
        const epW = ep.width * scale;
        const wallThick = 6;

        switch (ep.wall) {
          case 'bottom':
            ex = ox + ep.position * scale - epW / 2;
            ey = oy + wW - wallThick / 2;
            ew = epW; eh = wallThick;
            break;
          case 'top':
            ex = ox + ep.position * scale - epW / 2;
            ey = oy - wallThick / 2;
            ew = epW; eh = wallThick;
            break;
          case 'left':
            ex = ox - wallThick / 2;
            ey = oy + ep.position * scale - epW / 2;
            ew = wallThick; eh = epW;
            break;
          case 'right':
            ex = ox + wL - wallThick / 2;
            ey = oy + ep.position * scale - epW / 2;
            ew = wallThick; eh = epW;
            break;
        }

        return (
          <g key={ep.id}>
            <rect x={ex} y={ey} width={ew} height={eh} fill="white" stroke="#dc2626" strokeWidth={1.5} />
            <text
              x={ex + ew / 2}
              y={ey + eh / 2 + (ep.wall === 'bottom' ? 14 : ep.wall === 'top' ? -6 : 0)}
              textAnchor="middle" dominantBaseline="middle"
              fontSize="7" fontFamily="Courier New, monospace" fill="#dc2626" fontWeight="bold"
            >
              {ep.label}
            </text>
          </g>
        );
      })}

      {/* Rack placements */}
      {placements.map((placement) => {
        const rt = getRackType(placement.rackTypeId);
        if (!rt) return null;
        rackRowCounter++;

        const rackWidth = rt.bayWidth * placement.bays;
        const palletsPerLevel = Math.floor(rt.bayWidth / pallet.width);
        const totalPallets = placement.bays * palletsPerLevel * rt.levels;

        const px = ox + placement.x * scale;
        const py = oy + placement.y * scale;
        const rw = (placement.rotation === 90 ? rt.rackDepth : rackWidth) * scale;
        const rh = (placement.rotation === 90 ? rackWidth : rt.rackDepth) * scale;

        return (
          <g key={placement.id}>
            {/* Rack body with color fill */}
            <rect
              x={px} y={py} width={rw} height={rh}
              fill={rt.color + '20'} stroke={rt.color} strokeWidth={1.2}
            />

            {/* Bay dividers */}
            {Array.from({ length: placement.bays - 1 }).map((_, i) => {
              const isRotated = placement.rotation === 90;
              return isRotated ? (
                <line key={i}
                  x1={px} y1={py + (i + 1) * rt.bayWidth * scale}
                  x2={px + rw} y2={py + (i + 1) * rt.bayWidth * scale}
                  stroke={rt.color} strokeWidth={0.4} strokeDasharray="2,2"
                />
              ) : (
                <line key={i}
                  x1={px + (i + 1) * rt.bayWidth * scale} y1={py}
                  x2={px + (i + 1) * rt.bayWidth * scale} y2={py + rh}
                  stroke={rt.color} strokeWidth={0.4} strokeDasharray="2,2"
                />
              );
            })}

            {/* Upright indicator lines */}
            <line x1={px + 1.5} y1={py} x2={px + 1.5} y2={py + rh} stroke={rt.color} strokeWidth={2} />
            <line x1={px + rw - 1.5} y1={py} x2={px + rw - 1.5} y2={py + rh} stroke={rt.color} strokeWidth={2} />

            {/* Row number circle */}
            <circle cx={px + 10} cy={py + rh / 2} r={6} fill={rt.color} />
            <text
              x={px + 10} y={py + rh / 2 + 2.5}
              textAnchor="middle" fontSize="6" fontFamily="Courier New, monospace" fill="white" fontWeight="bold"
            >
              {rackRowCounter}
            </text>

            {/* Rack label */}
            <text
              x={px + rw / 2} y={py + rh / 2 + 2.5}
              textAnchor="middle" fontSize="7" fontFamily="Courier New, monospace"
              fill={rt.color} fontWeight="bold"
            >
              {rt.name}-{placement.bays}B | {totalPallets}P
            </text>
          </g>
        );
      })}

      {/* Dimension annotations */}
      <DimensionLine
        x1={ox} y1={oy} x2={ox + wL} y2={oy}
        label={`${formatDimension(warehouse.length, unit)} ${unit}`}
        offset={25} side="top" fontSize={9}
      />
      <DimensionLine
        x1={ox} y1={oy} x2={ox} y2={oy + wW}
        label={`${formatDimension(warehouse.width, unit)} ${unit}`}
        offset={25} side="left" fontSize={9}
      />

      {/* Gangway width dimensions */}
      {gangways.map((g) => (
        <DimensionLine
          key={`dim-${g.id}`}
          x1={ox + g.x * scale} y1={oy + wW}
          x2={ox + (g.x + g.width) * scale} y2={oy + wW}
          label={`${formatDimension(g.width, unit)}`}
          offset={12} side="bottom" fontSize={7}
        />
      ))}

      {/* Scale bar and info */}
      <g transform={`translate(${ox}, ${oy + wW + 50})`}>
        <text x={0} y={0} fontSize="7" fontFamily="Courier New, monospace" fill="#64748b">
          Scale: 1:{Math.round(1 / scale)} | Grid: 1000 {unit} | Height: {formatDimension(warehouse.height, unit)} {unit}
        </text>
        <line x1={0} y1={8} x2={5000 * scale} y2={8} stroke="#1e293b" strokeWidth={1} />
        <line x1={0} y1={5} x2={0} y2={11} stroke="#1e293b" strokeWidth={0.5} />
        <line x1={5000 * scale} y1={5} x2={5000 * scale} y2={11} stroke="#1e293b" strokeWidth={0.5} />
        <text x={5000 * scale / 2} y={18} textAnchor="middle" fontSize="6" fontFamily="Courier New, monospace" fill="#64748b">
          {formatDimension(5000, unit)} {unit}
        </text>
      </g>

      {/* North arrow */}
      <g transform={`translate(${width - 35}, ${oy + 5})`}>
        <polygon points="0,-15 -5,0 5,0" fill="#1e293b" />
        <line x1={0} y1={0} x2={0} y2={10} stroke="#1e293b" strokeWidth={1} />
        <text x={0} y={-18} textAnchor="middle" fontSize="8" fontFamily="Courier New, monospace" fill="#1e293b" fontWeight="bold">N</text>
      </g>
    </svg>
  );
});
