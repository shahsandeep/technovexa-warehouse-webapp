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
        {/* Hatch pattern for gangways */}
        <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="8" stroke="#94a3b8" strokeWidth="0.5" />
        </pattern>
        {/* Grid pattern */}
        <pattern id="grid" width={1000 * scale} height={1000 * scale} patternUnits="userSpaceOnUse">
          <rect width={1000 * scale} height={1000 * scale} fill="none" stroke="#f0f0f0" strokeWidth="0.3" />
        </pattern>
      </defs>

      {/* Title */}
      <text x={width / 2} y={16} textAnchor="middle" fontSize="12" fontFamily="Courier New, monospace" fontWeight="bold" fill="#1e293b">
        WAREHOUSE GROUND PLAN - {warehouse.projectName.toUpperCase()}
      </text>

      {/* Grid background */}
      <rect x={ox} y={oy} width={wL} height={wW} fill="url(#grid)" />

      {/* Warehouse boundary - thick walls */}
      <rect
        x={ox} y={oy}
        width={wL} height={wW}
        fill="none"
        stroke="#1e293b"
        strokeWidth={2.5}
      />

      {/* Wall hatching (thin inner line) */}
      <rect
        x={ox + 2} y={oy + 2}
        width={wL - 4} height={wW - 4}
        fill="none"
        stroke="#64748b"
        strokeWidth={0.3}
      />

      {/* Gangways */}
      {gangways.map((g) => (
        <g key={g.id}>
          <rect
            x={ox + g.x * scale}
            y={oy + g.y * scale}
            width={g.width * scale}
            height={g.height * scale}
            fill="url(#hatch)"
            stroke="#94a3b8"
            strokeWidth={0.5}
            strokeDasharray="4,2"
          />
          <text
            x={ox + (g.x + g.width / 2) * scale}
            y={oy + (g.y + g.height / 2) * scale}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="8"
            fontFamily="Courier New, monospace"
            fill="#64748b"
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
            ew = epW;
            eh = wallThick;
            break;
          case 'top':
            ex = ox + ep.position * scale - epW / 2;
            ey = oy - wallThick / 2;
            ew = epW;
            eh = wallThick;
            break;
          case 'left':
            ex = ox - wallThick / 2;
            ey = oy + ep.position * scale - epW / 2;
            ew = wallThick;
            eh = epW;
            break;
          case 'right':
            ex = ox + wL - wallThick / 2;
            ey = oy + ep.position * scale - epW / 2;
            ew = wallThick;
            eh = epW;
            break;
        }

        return (
          <g key={ep.id}>
            <rect x={ex} y={ey} width={ew} height={eh} fill="white" stroke="#dc2626" strokeWidth={1} />
            {/* Arrow indicating entry direction */}
            <text
              x={ex + ew / 2}
              y={ey + eh / 2 + (ep.wall === 'bottom' ? 14 : ep.wall === 'top' ? -6 : 0)}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="7"
              fontFamily="Courier New, monospace"
              fill="#dc2626"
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

        const rackWidth = rt.bayWidth * placement.bays;
        const rackDepth = rt.rackDepth;
        const palletsPerLevel = Math.floor(rt.bayWidth / pallet.width);

        const px = ox + placement.x * scale;
        const py = oy + placement.y * scale;

        if (placement.rotation === 90) {
          const rw = rackDepth * scale;
          const rh = rackWidth * scale;
          return (
            <g key={placement.id}>
              <rect
                x={px} y={py}
                width={rw} height={rh}
                fill={rt.color + '18'}
                stroke={rt.color}
                strokeWidth={1}
              />
              {/* Bay dividers */}
              {Array.from({ length: placement.bays - 1 }).map((_, i) => (
                <line
                  key={i}
                  x1={px}
                  y1={py + (i + 1) * rt.bayWidth * scale}
                  x2={px + rw}
                  y2={py + (i + 1) * rt.bayWidth * scale}
                  stroke={rt.color}
                  strokeWidth={0.3}
                  strokeDasharray="2,2"
                />
              ))}
              {/* Upright lines (vertical) */}
              <line x1={px + 2} y1={py} x2={px + 2} y2={py + rh} stroke={rt.color} strokeWidth={1.5} />
              <line x1={px + rw - 2} y1={py} x2={px + rw - 2} y2={py + rh} stroke={rt.color} strokeWidth={1.5} />

              <text
                x={px + rw / 2} y={py + rh / 2}
                textAnchor="middle" dominantBaseline="middle"
                fontSize="7" fontFamily="Courier New, monospace"
                fill={rt.color} fontWeight="bold"
                transform={`rotate(-90, ${px + rw / 2}, ${py + rh / 2})`}
              >
                {rt.name} ({placement.bays}B x {rt.levels}L = {placement.bays * palletsPerLevel * rt.levels}P)
              </text>
            </g>
          );
        }

        const rw = rackWidth * scale;
        const rh = rackDepth * scale;

        return (
          <g key={placement.id}>
            {/* Rack outline */}
            <rect
              x={px} y={py}
              width={rw} height={rh}
              fill={rt.color + '18'}
              stroke={rt.color}
              strokeWidth={1}
            />

            {/* Bay dividers */}
            {Array.from({ length: placement.bays - 1 }).map((_, i) => (
              <line
                key={i}
                x1={px + (i + 1) * rt.bayWidth * scale}
                y1={py}
                x2={px + (i + 1) * rt.bayWidth * scale}
                y2={py + rh}
                stroke={rt.color}
                strokeWidth={0.3}
                strokeDasharray="2,2"
              />
            ))}

            {/* Upright lines (horizontal along top/bottom) */}
            <line x1={px} y1={py + 2} x2={px + rw} y2={py + 2} stroke={rt.color} strokeWidth={1.5} />
            <line x1={px} y1={py + rh - 2} x2={px + rw} y2={py + rh - 2} stroke={rt.color} strokeWidth={1.5} />

            {/* Rack label */}
            <text
              x={px + rw / 2}
              y={py + rh / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="7"
              fontFamily="Courier New, monospace"
              fill={rt.color}
              fontWeight="bold"
            >
              {rt.name} ({placement.bays}B x {rt.levels}L = {placement.bays * palletsPerLevel * rt.levels}P)
            </text>
          </g>
        );
      })}

      {/* Dimension annotations */}
      <DimensionLine
        x1={ox} y1={oy}
        x2={ox + wL} y2={oy}
        label={`${formatDimension(warehouse.length, unit)} ${unit}`}
        offset={25}
        side="top"
        fontSize={9}
      />
      <DimensionLine
        x1={ox} y1={oy}
        x2={ox} y2={oy + wW}
        label={`${formatDimension(warehouse.width, unit)} ${unit}`}
        offset={25}
        side="left"
        fontSize={9}
      />

      {/* Aisle width dimensions for gangways */}
      {gangways.map((g) => {
        const gx = ox + g.x * scale;
        const gw = g.width * scale;
        return (
          <DimensionLine
            key={`dim-${g.id}`}
            x1={gx} y1={oy + wW}
            x2={gx + gw} y2={oy + wW}
            label={`${formatDimension(g.width, unit)}`}
            offset={12}
            side="bottom"
            fontSize={7}
          />
        );
      })}

      {/* Scale indicator */}
      <g transform={`translate(${ox}, ${oy + wW + 55})`}>
        <text x={0} y={0} fontSize="7" fontFamily="Courier New, monospace" fill="#64748b">
          Scale: 1:{Math.round(1 / scale)} | Grid: 1000 {unit}
        </text>
        {/* Scale bar */}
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
