import { useRef, useState, useCallback, useEffect } from 'react';
import type { WarehouseConfig, PalletConfig, RackType, RackPlacement, Gangway, EntryPoint } from '../types';
import { formatDimension } from '../utils/geometry';

interface Props {
  warehouse: WarehouseConfig;
  pallet: PalletConfig;
  rackTypes: RackType[];
  placements: RackPlacement[];
  gangways: Gangway[];
  entryPoints: EntryPoint[];
  selectedId: string | null;
  placingRackTypeId: string | null;
  onSelect: (id: string | null) => void;
  onUpdatePlacement: (id: string, updates: Partial<RackPlacement>) => void;
  onAddPlacement: (rackTypeId: string, x: number, y: number, bays?: number) => string;
  onRemovePlacement: (id: string) => void;
  onDuplicatePlacement: (id: string) => void;
  onRotatePlacement: (id: string) => void;
  onPushHistory: () => void;
  onCancelPlacing: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onAutoLayout: () => void;
}

interface DragState {
  type: 'move' | 'pan' | 'resize-left' | 'resize-right';
  placementId?: string;
  startMouseX: number;
  startMouseY: number;
  startX: number;
  startY: number;
  startBays?: number;
  bayWidth?: number;
  rotation?: number;
  hasMoved: boolean;
}

const GRID_SIZE = 100; // 100mm snap
const MAJOR_GRID = 1000; // 1m major grid

export function InteractiveFloorPlan({
  warehouse, pallet, rackTypes, placements, gangways, entryPoints,
  selectedId, placingRackTypeId,
  onSelect, onUpdatePlacement, onAddPlacement, onRemovePlacement,
  onDuplicatePlacement, onRotatePlacement,
  onPushHistory, onCancelPlacing, onUndo, onRedo, canUndo, canRedo,
  onAutoLayout,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const [zoom, setZoom] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [gridSnap, setGridSnap] = useState(true);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [ghostPos, setGhostPos] = useState<{ x: number; y: number } | null>(null);
  const [showGrid, setShowGrid] = useState(true);

  // ViewBox calculation - work in warehouse mm coordinates
  const margin = Math.max(warehouse.length, warehouse.width) * 0.08;
  const baseW = warehouse.length + 2 * margin;
  const baseH = warehouse.width + 2 * margin;
  const vbW = baseW / zoom;
  const vbH = baseH / zoom;
  const vbX = -margin + panX;
  const vbY = -margin + panY;
  const viewBoxStr = `${vbX} ${vbY} ${vbW} ${vbH}`;

  // Scale-dependent sizes (text/stroke sizes that look good at any zoom)
  const baseScale = Math.max(warehouse.length, warehouse.width);
  const fontSize = {
    title: baseScale * 0.012,
    subtitle: baseScale * 0.008,
    rackLabel: baseScale * 0.005,
    rowNum: baseScale * 0.004,
    dimLabel: baseScale * 0.006,
    gridLabel: baseScale * 0.005,
    small: baseScale * 0.004,
  };
  const strokeW = {
    wall: baseScale * 0.001,
    rack: baseScale * 0.0004,
    grid: baseScale * 0.0001,
    majorGrid: baseScale * 0.0002,
    selection: baseScale * 0.0006,
    aisle: baseScale * 0.00015,
  };

  const getRackType = useCallback((id: string) => rackTypes.find((rt) => rt.id === id), [rackTypes]);

  // Coordinate conversion: screen pixels → warehouse mm
  const screenToWH = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const x = vbX + ((clientX - rect.left) / rect.width) * vbW;
    const y = vbY + ((clientY - rect.top) / rect.height) * vbH;
    return { x, y };
  }, [vbX, vbY, vbW, vbH]);

  const snap = useCallback((val: number) => {
    return gridSnap ? Math.round(val / GRID_SIZE) * GRID_SIZE : val;
  }, [gridSnap]);

  // Get rack dimensions for a placement
  const getRackDims = useCallback((p: RackPlacement) => {
    const rt = getRackType(p.rackTypeId);
    if (!rt) return { w: 0, h: 0 };
    const totalW = rt.bayWidth * p.bays;
    const w = p.rotation === 90 ? rt.rackDepth : totalW;
    const h = p.rotation === 90 ? totalW : rt.rackDepth;
    return { w, h };
  }, [getRackType]);

  // Check collision between two placements
  const checkCollision = useCallback((p: RackPlacement, others: RackPlacement[]) => {
    const d1 = getRackDims(p);
    for (const other of others) {
      if (other.id === p.id) continue;
      const d2 = getRackDims(other);
      if (
        p.x < other.x + d2.w &&
        p.x + d1.w > other.x &&
        p.y < other.y + d2.h &&
        p.y + d1.h > other.y
      ) return true;
    }
    return false;
  }, [getRackDims]);

  // ─── Zoom ───
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const svg = svgRef.current!;
    const rect = svg.getBoundingClientRect();
    // Mouse position in viewBox coords
    const mx = vbX + ((e.clientX - rect.left) / rect.width) * vbW;
    const my = vbY + ((e.clientY - rect.top) / rect.height) * vbH;
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const newZoom = Math.min(20, Math.max(0.2, zoom * factor));
    // Adjust pan so point under cursor stays fixed
    const newVbW = baseW / newZoom;
    const newVbH = baseH / newZoom;
    const fxOld = (mx - vbX) / vbW;
    const fyOld = (my - vbY) / vbH;
    const newVbX = mx - fxOld * newVbW;
    const newVbY = my - fyOld * newVbH;
    setZoom(newZoom);
    setPanX(newVbX + margin);
    setPanY(newVbY + margin);
  }, [zoom, vbX, vbY, vbW, vbH, baseW, baseH, margin]);

  const fitToView = useCallback(() => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
  }, []);

  const zoomIn = useCallback(() => setZoom((z) => Math.min(20, z * 1.3)), []);
  const zoomOut = useCallback(() => setZoom((z) => Math.max(0.2, z / 1.3)), []);

  // ─── Pointer events ───
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return;

    // Middle button or space key held → pan
    if (e.button === 1) {
      e.preventDefault();
      dragRef.current = {
        type: 'pan',
        startMouseX: e.clientX,
        startMouseY: e.clientY,
        startX: panX,
        startY: panY,
        hasMoved: false,
      };
      svg.setPointerCapture(e.pointerId);
      return;
    }

    // Left button on empty space
    if (e.button === 0) {
      // If in placing mode, place the rack
      if (placingRackTypeId && ghostPos) {
        const newId = onAddPlacement(placingRackTypeId, snap(ghostPos.x), snap(ghostPos.y), 1);
        onPushHistory();
        onSelect(newId);
        // Don't cancel placing - allow placing multiple
        return;
      }

      // Check if we clicked on a rack (handled by rack group onPointerDown)
      // If we reach here, it's an empty space click → deselect
      // We set up a pan drag as fallback
      dragRef.current = {
        type: 'pan',
        startMouseX: e.clientX,
        startMouseY: e.clientY,
        startX: panX,
        startY: panY,
        hasMoved: false,
      };
      svg.setPointerCapture(e.pointerId);
    }
  }, [panX, panY, placingRackTypeId, ghostPos, snap, onAddPlacement, onPushHistory, onSelect]);

  const handleRackPointerDown = useCallback((e: React.PointerEvent, placementId: string) => {
    e.stopPropagation();
    if (e.button !== 0) return;

    const p = placements.find((pl) => pl.id === placementId);
    if (!p) return;

    onSelect(placementId);
    dragRef.current = {
      type: 'move',
      placementId,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startX: p.x,
      startY: p.y,
      hasMoved: false,
    };
    svgRef.current?.setPointerCapture(e.pointerId);
  }, [placements, onSelect]);

  const handleResizePointerDown = useCallback((e: React.PointerEvent, placementId: string, side: 'left' | 'right') => {
    e.stopPropagation();
    if (e.button !== 0) return;

    const p = placements.find((pl) => pl.id === placementId);
    if (!p) return;
    const rt = getRackType(p.rackTypeId);
    if (!rt) return;

    onSelect(placementId);
    dragRef.current = {
      type: side === 'left' ? 'resize-left' : 'resize-right',
      placementId,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startX: p.x,
      startY: p.y,
      startBays: p.bays,
      bayWidth: rt.bayWidth,
      rotation: p.rotation,
      hasMoved: false,
    };
    svgRef.current?.setPointerCapture(e.pointerId);
  }, [placements, getRackType, onSelect]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    // Update ghost position for placing mode
    if (placingRackTypeId) {
      const pos = screenToWH(e.clientX, e.clientY);
      setGhostPos({ x: snap(pos.x), y: snap(pos.y) });
    }

    const drag = dragRef.current;
    if (!drag) return;

    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();

    if (drag.type === 'pan') {
      const dxPx = e.clientX - drag.startMouseX;
      const dyPx = e.clientY - drag.startMouseY;
      if (Math.abs(dxPx) > 3 || Math.abs(dyPx) > 3) drag.hasMoved = true;
      const dxWH = -(dxPx / rect.width) * vbW;
      const dyWH = -(dyPx / rect.height) * vbH;
      setPanX(drag.startX + dxWH);
      setPanY(drag.startY + dyWH);
    }

    if (drag.type === 'move' && drag.placementId) {
      const dxPx = e.clientX - drag.startMouseX;
      const dyPx = e.clientY - drag.startMouseY;
      if (Math.abs(dxPx) > 2 || Math.abs(dyPx) > 2) drag.hasMoved = true;
      const dxWH = (dxPx / rect.width) * vbW;
      const dyWH = (dyPx / rect.height) * vbH;
      const newX = snap(drag.startX + dxWH);
      const newY = snap(drag.startY + dyWH);
      // Clamp to warehouse bounds
      const dims = getRackDims({ ...placements.find((p) => p.id === drag.placementId)!, x: newX, y: newY });
      const clampedX = Math.max(0, Math.min(warehouse.length - dims.w, newX));
      const clampedY = Math.max(0, Math.min(warehouse.width - dims.h, newY));
      onUpdatePlacement(drag.placementId, { x: clampedX, y: clampedY });
    }

    if ((drag.type === 'resize-left' || drag.type === 'resize-right') && drag.placementId && drag.bayWidth && drag.startBays != null) {
      const dxPx = e.clientX - drag.startMouseX;
      const dyPx = e.clientY - drag.startMouseY;
      if (Math.abs(dxPx) > 2 || Math.abs(dyPx) > 2) drag.hasMoved = true;

      // Use axis matching bay direction
      const isRotated = drag.rotation === 90;
      const deltaPx = isRotated ? dyPx : dxPx;
      const viewLen = isRotated ? vbH : vbW;
      const containerLen = isRotated ? rect.height : rect.width;
      const deltaWH = (deltaPx / containerLen) * viewLen;
      const deltaBays = Math.round(deltaWH / drag.bayWidth);

      if (drag.type === 'resize-right') {
        const newBays = Math.max(1, drag.startBays + deltaBays);
        onUpdatePlacement(drag.placementId, { bays: newBays });
      } else {
        // resize-left: grow leftward, adjust position
        const newBays = Math.max(1, drag.startBays - deltaBays);
        const bayDiff = drag.startBays - newBays;
        if (isRotated) {
          const newY = drag.startY + bayDiff * drag.bayWidth;
          onUpdatePlacement(drag.placementId, { bays: newBays, y: Math.max(0, newY) });
        } else {
          const newX = drag.startX + bayDiff * drag.bayWidth;
          onUpdatePlacement(drag.placementId, { bays: newBays, x: Math.max(0, newX) });
        }
      }
    }
  }, [placingRackTypeId, screenToWH, snap, vbW, vbH, getRackDims, placements, warehouse, onUpdatePlacement]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (drag) {
      if (drag.type === 'pan' && !drag.hasMoved) {
        // It was a click on empty space, not a drag → deselect
        onSelect(null);
      }
      if ((drag.type === 'move' || drag.type === 'resize-left' || drag.type === 'resize-right') && drag.hasMoved) {
        onPushHistory();
      }
      dragRef.current = null;
      svgRef.current?.releasePointerCapture(e.pointerId);
    }
  }, [onSelect, onPushHistory]);

  // ─── Drag and Drop from palette ───
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    const pos = screenToWH(e.clientX, e.clientY);
    setGhostPos({ x: snap(pos.x), y: snap(pos.y) });
  }, [screenToWH, snap]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const rackTypeId = e.dataTransfer.getData('application/rack-type-id');
    if (!rackTypeId) return;
    const pos = screenToWH(e.clientX, e.clientY);
    const newId = onAddPlacement(rackTypeId, snap(pos.x), snap(pos.y), 1);
    onPushHistory();
    onSelect(newId);
    setGhostPos(null);
  }, [screenToWH, snap, onAddPlacement, onPushHistory, onSelect]);

  const handleDragLeave = useCallback(() => {
    setGhostPos(null);
  }, []);

  // ─── Keyboard shortcuts ───
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Only handle if canvas area is focused
      if (!containerRef.current?.contains(document.activeElement) && document.activeElement !== document.body) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) {
          e.preventDefault();
          onRemovePlacement(selectedId);
          onPushHistory();
          onSelect(null);
        }
      }
      if (e.key === 'r' || e.key === 'R') {
        if (selectedId && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          onRotatePlacement(selectedId);
          onPushHistory();
        }
      }
      if (e.key === 'd' && (e.ctrlKey || e.metaKey)) {
        if (selectedId) {
          e.preventDefault();
          onDuplicatePlacement(selectedId);
          onPushHistory();
        }
      }
      if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault();
        onUndo();
      }
      if ((e.key === 'z' && (e.ctrlKey || e.metaKey) && e.shiftKey) ||
          (e.key === 'y' && (e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        onRedo();
      }
      if (e.key === 'Escape') {
        if (placingRackTypeId) {
          onCancelPlacing();
          setGhostPos(null);
        } else {
          onSelect(null);
        }
      }
      if (e.key === 'g' || e.key === 'G') {
        if (!e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          setGridSnap((s) => !s);
        }
      }
      if (e.key === '0' || e.key === 'Home') {
        e.preventDefault();
        fitToView();
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomIn();
      }
      if (e.key === '-') {
        e.preventDefault();
        zoomOut();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedId, placingRackTypeId, onRemovePlacement, onRotatePlacement, onDuplicatePlacement,
      onPushHistory, onSelect, onUndo, onRedo, onCancelPlacing, fitToView, zoomIn, zoomOut]);

  // Detect aisles
  const aisleRegions: Array<{ y: number; height: number }> = [];
  if (placements.length > 0) {
    const sorted = placements
      .map((p) => {
        const rt = getRackType(p.rackTypeId);
        return rt ? { y: p.y, bottom: p.y + (p.rotation === 90 ? rt.bayWidth * p.bays : rt.rackDepth) } : null;
      })
      .filter((x): x is { y: number; bottom: number } => x !== null)
      .sort((a, b) => a.y - b.y);
    for (let i = 0; i < sorted.length - 1; i++) {
      const gap = sorted[i + 1].y - sorted[i].bottom;
      if (gap > 500) {
        aisleRegions.push({ y: sorted[i].bottom, height: gap });
      }
    }
  }

  // Ghost rack for placing mode
  const ghostRt = placingRackTypeId ? getRackType(placingRackTypeId) : null;

  // Track rack row numbers
  let rackRowCounter = 0;

  const unit = warehouse.unit;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full overflow-hidden bg-gray-50"
      tabIndex={0}
      style={{ outline: 'none' }}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragLeave={handleDragLeave}
    >
      {/* Toolbar overlay */}
      <div className="absolute top-2 left-2 z-10 flex items-center gap-1 bg-white/95 backdrop-blur rounded-lg shadow-md border border-gray-200 px-2 py-1">
        <ToolBtn title="Undo (Ctrl+Z)" onClick={onUndo} disabled={!canUndo}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a4 4 0 014 4v0a4 4 0 01-4 4H3m0-8l4-4m-4 4l4 4" />
        </ToolBtn>
        <ToolBtn title="Redo (Ctrl+Shift+Z)" onClick={onRedo} disabled={!canRedo}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10H11a4 4 0 00-4 4v0a4 4 0 004 4h10m0-8l-4-4m4 4l-4 4" />
        </ToolBtn>
        <div className="w-px h-5 bg-gray-300 mx-1" />
        <ToolBtn title="Zoom In (+)" onClick={zoomIn}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v12m6-6H6" />
        </ToolBtn>
        <ToolBtn title="Zoom Out (-)" onClick={zoomOut}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 12H6" />
        </ToolBtn>
        <ToolBtn title="Fit to View (0)" onClick={fitToView}>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" />
        </ToolBtn>
        <div className="w-px h-5 bg-gray-300 mx-1" />
        <button
          title={`Grid Snap: ${gridSnap ? 'ON' : 'OFF'} (G)`}
          onClick={() => setGridSnap((s) => !s)}
          className={`px-2 py-1 text-[10px] font-semibold rounded transition-colors ${
            gridSnap ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
          }`}
        >
          SNAP {gridSnap ? 'ON' : 'OFF'}
        </button>
        <button
          title="Toggle Grid"
          onClick={() => setShowGrid((s) => !s)}
          className={`px-2 py-1 text-[10px] font-semibold rounded transition-colors ${
            showGrid ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
          }`}
        >
          GRID
        </button>
        <div className="w-px h-5 bg-gray-300 mx-1" />
        {selectedId && (
          <>
            <ToolBtn title="Rotate (R)" onClick={() => { onRotatePlacement(selectedId); onPushHistory(); }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.49 9A9 9 0 005.64 5.64L4 9m16 6l-1.64 3.36A9 9 0 013.51 15" />
            </ToolBtn>
            <ToolBtn title="Duplicate (Ctrl+D)" onClick={() => { onDuplicatePlacement(selectedId); onPushHistory(); }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </ToolBtn>
            <ToolBtn title="Delete (Del)" onClick={() => { onRemovePlacement(selectedId); onPushHistory(); onSelect(null); }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </ToolBtn>
          </>
        )}
        <div className="w-px h-5 bg-gray-300 mx-1" />
        <button
          onClick={onAutoLayout}
          className="px-2 py-1 text-[10px] font-semibold rounded bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-colors"
        >
          AUTO LAYOUT
        </button>
      </div>

      {/* Zoom indicator */}
      <div className="absolute bottom-2 left-2 z-10 bg-white/90 rounded px-2 py-1 text-[10px] text-gray-500 font-mono shadow">
        {Math.round(zoom * 100)}% | Grid: {gridSnap ? `${GRID_SIZE}mm` : 'OFF'}
        {placingRackTypeId && <span className="ml-2 text-blue-600 font-semibold">Click to place rack (Esc to cancel)</span>}
      </div>

      {/* Keyboard hints */}
      <div className="absolute bottom-2 right-2 z-10 bg-white/90 rounded px-2 py-1 text-[10px] text-gray-400 font-mono shadow hidden lg:block">
        Scroll: zoom | Drag: move rack | Middle-drag: pan | R: rotate | Del: delete | G: snap
      </div>

      {/* SVG Canvas */}
      <svg
        ref={svgRef}
        className="w-full h-full"
        viewBox={viewBoxStr}
        preserveAspectRatio="xMidYMid meet"
        style={{ cursor: placingRackTypeId ? 'crosshair' : dragRef.current?.type === 'pan' ? 'grabbing' : 'default' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Grid */}
        {showGrid && (
          <g>
            {/* Major grid (1m) */}
            {Array.from({ length: Math.ceil(warehouse.length / MAJOR_GRID) + 1 }).map((_, i) => (
              <line key={`gx-${i}`} x1={i * MAJOR_GRID} y1={0} x2={i * MAJOR_GRID} y2={warehouse.width}
                stroke="#e5e7eb" strokeWidth={strokeW.majorGrid} />
            ))}
            {Array.from({ length: Math.ceil(warehouse.width / MAJOR_GRID) + 1 }).map((_, i) => (
              <line key={`gy-${i}`} x1={0} y1={i * MAJOR_GRID} x2={warehouse.length} y2={i * MAJOR_GRID}
                stroke="#e5e7eb" strokeWidth={strokeW.majorGrid} />
            ))}
          </g>
        )}

        {/* Warehouse boundary */}
        <rect x={0} y={0} width={warehouse.length} height={warehouse.width}
          fill="#fafafa" stroke="#1e293b" strokeWidth={strokeW.wall * 2} />
        {/* Inner wall line */}
        <rect x={strokeW.wall * 2} y={strokeW.wall * 2}
          width={warehouse.length - strokeW.wall * 4} height={warehouse.width - strokeW.wall * 4}
          fill="none" stroke="#94a3b8" strokeWidth={strokeW.wall * 0.5} />

        {/* Aisle regions */}
        {aisleRegions.map((aisle, idx) => (
          <g key={`aisle-${idx}`}>
            <rect x={strokeW.wall * 3} y={aisle.y} width={warehouse.length - strokeW.wall * 6} height={aisle.height}
              fill="#f0fdf4" stroke="none" />
            <line x1={warehouse.length * 0.02} y1={aisle.y + aisle.height / 2}
              x2={warehouse.length * 0.98} y2={aisle.y + aisle.height / 2}
              stroke="#86efac" strokeWidth={strokeW.aisle} strokeDasharray={`${baseScale * 0.004},${baseScale * 0.002}`} />
            <text x={warehouse.length / 2} y={aisle.y + aisle.height / 2 + fontSize.small * 0.4}
              textAnchor="middle" fontSize={fontSize.small} fontFamily="Courier New, monospace" fill="#16a34a" fontWeight="bold">
              AISLE ({formatDimension(aisle.height, unit)} {unit})
            </text>
          </g>
        ))}

        {/* Gangways */}
        {gangways.map((g) => (
          <g key={g.id}>
            <rect x={g.x} y={g.y} width={g.width} height={g.height}
              fill="#f1f5f9" stroke="#94a3b8" strokeWidth={strokeW.rack} strokeDasharray={`${baseScale * 0.002},${baseScale * 0.001}`} />
            <text x={g.x + g.width / 2} y={g.y + g.height / 2}
              textAnchor="middle" dominantBaseline="middle"
              fontSize={fontSize.small} fontFamily="Courier New, monospace" fill="#64748b"
              transform={`rotate(-90, ${g.x + g.width / 2}, ${g.y + g.height / 2})`}>
              {g.label}
            </text>
          </g>
        ))}

        {/* Entry points */}
        {entryPoints.map((ep) => {
          let ex: number, ey: number, ew: number, eh: number;
          const epW = ep.width;
          const wallThick = strokeW.wall * 4;
          switch (ep.wall) {
            case 'bottom': ex = ep.position - epW / 2; ey = warehouse.width - wallThick / 2; ew = epW; eh = wallThick; break;
            case 'top': ex = ep.position - epW / 2; ey = -wallThick / 2; ew = epW; eh = wallThick; break;
            case 'left': ex = -wallThick / 2; ey = ep.position - epW / 2; ew = wallThick; eh = epW; break;
            case 'right': ex = warehouse.length - wallThick / 2; ey = ep.position - epW / 2; ew = wallThick; eh = epW; break;
          }
          return (
            <g key={ep.id}>
              <rect x={ex} y={ey} width={ew} height={eh} fill="white" stroke="#dc2626" strokeWidth={strokeW.rack * 2} />
              <text x={ex + ew / 2} y={ey + eh / 2 + (ep.wall === 'bottom' ? fontSize.small * 2 : ep.wall === 'top' ? -fontSize.small : 0)}
                textAnchor="middle" dominantBaseline="middle"
                fontSize={fontSize.small} fontFamily="Courier New, monospace" fill="#dc2626" fontWeight="bold">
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

          const totalW = rt.bayWidth * placement.bays;
          const rw = placement.rotation === 90 ? rt.rackDepth : totalW;
          const rh = placement.rotation === 90 ? totalW : rt.rackDepth;
          const isSelected = selectedId === placement.id;
          const isHovered = hoverId === placement.id;
          const hasCollision = isSelected && checkCollision(placement, placements);
          const palletsPerLevel = Math.floor(rt.bayWidth / pallet.width);
          const totalPallets = placement.bays * palletsPerLevel * rt.levels;

          return (
            <g
              key={placement.id}
              style={{ cursor: 'move' }}
              onPointerDown={(e) => handleRackPointerDown(e, placement.id)}
              onPointerEnter={() => setHoverId(placement.id)}
              onPointerLeave={() => setHoverId(null)}
            >
              {/* Hover highlight */}
              {(isHovered || isSelected) && (
                <rect
                  x={placement.x - strokeW.selection} y={placement.y - strokeW.selection}
                  width={rw + strokeW.selection * 2} height={rh + strokeW.selection * 2}
                  fill="none"
                  stroke={hasCollision ? '#ef4444' : isSelected ? '#2563eb' : '#93c5fd'}
                  strokeWidth={strokeW.selection}
                  strokeDasharray={isSelected ? `${baseScale * 0.003},${baseScale * 0.0015}` : 'none'}
                  rx={strokeW.selection * 2}
                />
              )}

              {/* Rack body */}
              <rect x={placement.x} y={placement.y} width={rw} height={rh}
                fill={rt.color + '25'} stroke={rt.color} strokeWidth={strokeW.rack * 1.5} />

              {/* Bay dividers */}
              {Array.from({ length: placement.bays - 1 }).map((_, i) => {
                const isRotated = placement.rotation === 90;
                return isRotated ? (
                  <line key={i}
                    x1={placement.x} y1={placement.y + (i + 1) * rt.bayWidth}
                    x2={placement.x + rw} y2={placement.y + (i + 1) * rt.bayWidth}
                    stroke={rt.color} strokeWidth={strokeW.grid * 2} strokeDasharray={`${baseScale * 0.001},${baseScale * 0.001}`} />
                ) : (
                  <line key={i}
                    x1={placement.x + (i + 1) * rt.bayWidth} y1={placement.y}
                    x2={placement.x + (i + 1) * rt.bayWidth} y2={placement.y + rh}
                    stroke={rt.color} strokeWidth={strokeW.grid * 2} strokeDasharray={`${baseScale * 0.001},${baseScale * 0.001}`} />
                );
              })}

              {/* Upright indicator lines */}
              <line x1={placement.x + strokeW.rack} y1={placement.y}
                x2={placement.x + strokeW.rack} y2={placement.y + rh}
                stroke={rt.color} strokeWidth={strokeW.rack * 3} />
              <line x1={placement.x + rw - strokeW.rack} y1={placement.y}
                x2={placement.x + rw - strokeW.rack} y2={placement.y + rh}
                stroke={rt.color} strokeWidth={strokeW.rack * 3} />

              {/* Row number circle */}
              <circle cx={placement.x + rh * 0.4} cy={placement.y + rh / 2} r={fontSize.rowNum * 1.2}
                fill={rt.color} />
              <text x={placement.x + rh * 0.4} y={placement.y + rh / 2 + fontSize.rowNum * 0.35}
                textAnchor="middle" fontSize={fontSize.rowNum} fontFamily="Courier New, monospace" fill="white" fontWeight="bold">
                {rackRowCounter}
              </text>

              {/* Rack label */}
              <text x={placement.x + rw / 2} y={placement.y + rh / 2 + fontSize.rackLabel * 0.35}
                textAnchor="middle" fontSize={fontSize.rackLabel} fontFamily="Courier New, monospace"
                fill={rt.color} fontWeight="bold">
                {rt.name}-{placement.bays}B | {totalPallets}P
              </text>

              {/* Selection handles & resize grips */}
              {isSelected && (() => {
                const isRotated = placement.rotation === 90;
                const handleThick = strokeW.selection * 5;
                const handleLen = (isRotated ? rw : rh) * 0.4;
                const handleOffset = (isRotated ? rw : rh) / 2 - handleLen / 2;

                return (
                  <>
                    {/* Corner dots */}
                    <circle cx={placement.x} cy={placement.y} r={strokeW.selection * 1.5} fill="#2563eb" />
                    <circle cx={placement.x + rw} cy={placement.y} r={strokeW.selection * 1.5} fill="#2563eb" />
                    <circle cx={placement.x} cy={placement.y + rh} r={strokeW.selection * 1.5} fill="#2563eb" />
                    <circle cx={placement.x + rw} cy={placement.y + rh} r={strokeW.selection * 1.5} fill="#2563eb" />

                    {/* Left resize handle */}
                    {isRotated ? (
                      // Rotated: bays along Y, so "left" = top edge
                      <rect
                        x={placement.x + handleOffset}
                        y={placement.y - handleThick / 2}
                        width={handleLen}
                        height={handleThick}
                        rx={handleThick / 2}
                        fill="#2563eb"
                        style={{ cursor: 'ns-resize' }}
                        onPointerDown={(e) => handleResizePointerDown(e, placement.id, 'left')}
                      />
                    ) : (
                      <rect
                        x={placement.x - handleThick / 2}
                        y={placement.y + handleOffset}
                        width={handleThick}
                        height={handleLen}
                        rx={handleThick / 2}
                        fill="#2563eb"
                        style={{ cursor: 'ew-resize' }}
                        onPointerDown={(e) => handleResizePointerDown(e, placement.id, 'left')}
                      />
                    )}

                    {/* Right resize handle */}
                    {isRotated ? (
                      // Rotated: bays along Y, so "right" = bottom edge
                      <rect
                        x={placement.x + handleOffset}
                        y={placement.y + rh - handleThick / 2}
                        width={handleLen}
                        height={handleThick}
                        rx={handleThick / 2}
                        fill="#2563eb"
                        style={{ cursor: 'ns-resize' }}
                        onPointerDown={(e) => handleResizePointerDown(e, placement.id, 'right')}
                      />
                    ) : (
                      <rect
                        x={placement.x + rw - handleThick / 2}
                        y={placement.y + handleOffset}
                        width={handleThick}
                        height={handleLen}
                        rx={handleThick / 2}
                        fill="#2563eb"
                        style={{ cursor: 'ew-resize' }}
                        onPointerDown={(e) => handleResizePointerDown(e, placement.id, 'right')}
                      />
                    )}
                  </>
                );
              })()}
            </g>
          );
        })}

        {/* Ghost placement for placing mode */}
        {ghostPos && ghostRt && (
          <rect
            x={ghostPos.x} y={ghostPos.y}
            width={ghostRt.bayWidth} height={ghostRt.rackDepth}
            fill={ghostRt.color + '30'} stroke={ghostRt.color} strokeWidth={strokeW.rack}
            strokeDasharray={`${baseScale * 0.002},${baseScale * 0.001}`}
            pointerEvents="none"
          />
        )}
        {/* Ghost for DnD (same visual) */}
        {ghostPos && !ghostRt && placingRackTypeId && (() => {
          const dndRt = getRackType(placingRackTypeId);
          if (!dndRt) return null;
          return (
            <rect
              x={ghostPos.x} y={ghostPos.y}
              width={dndRt.bayWidth} height={dndRt.rackDepth}
              fill={dndRt.color + '30'} stroke={dndRt.color} strokeWidth={strokeW.rack}
              strokeDasharray={`${baseScale * 0.002},${baseScale * 0.001}`}
              pointerEvents="none"
            />
          );
        })()}

        {/* Dimension annotations */}
        {/* Top dimension (length) */}
        <g>
          <line x1={0} y1={-margin * 0.3} x2={warehouse.length} y2={-margin * 0.3}
            stroke="#333" strokeWidth={strokeW.rack} />
          <line x1={0} y1={0} x2={0} y2={-margin * 0.35} stroke="#333" strokeWidth={strokeW.rack * 0.5} strokeDasharray={`${baseScale * 0.001},${baseScale * 0.001}`} />
          <line x1={warehouse.length} y1={0} x2={warehouse.length} y2={-margin * 0.35} stroke="#333" strokeWidth={strokeW.rack * 0.5} strokeDasharray={`${baseScale * 0.001},${baseScale * 0.001}`} />
          <text x={warehouse.length / 2} y={-margin * 0.35}
            textAnchor="middle" fontSize={fontSize.dimLabel} fontFamily="Courier New, monospace" fill="#333">
            {formatDimension(warehouse.length, unit)} {unit}
          </text>
        </g>
        {/* Left dimension (width) */}
        <g>
          <line x1={-margin * 0.3} y1={0} x2={-margin * 0.3} y2={warehouse.width}
            stroke="#333" strokeWidth={strokeW.rack} />
          <line x1={0} y1={0} x2={-margin * 0.35} y2={0} stroke="#333" strokeWidth={strokeW.rack * 0.5} strokeDasharray={`${baseScale * 0.001},${baseScale * 0.001}`} />
          <line x1={0} y1={warehouse.width} x2={-margin * 0.35} y2={warehouse.width} stroke="#333" strokeWidth={strokeW.rack * 0.5} strokeDasharray={`${baseScale * 0.001},${baseScale * 0.001}`} />
          <text x={-margin * 0.35} y={warehouse.width / 2}
            textAnchor="middle" fontSize={fontSize.dimLabel} fontFamily="Courier New, monospace" fill="#333"
            transform={`rotate(-90, ${-margin * 0.35}, ${warehouse.width / 2})`}>
            {formatDimension(warehouse.width, unit)} {unit}
          </text>
        </g>

        {/* Title */}
        <text x={warehouse.length / 2} y={-margin * 0.55}
          textAnchor="middle" fontSize={fontSize.title} fontFamily="Courier New, monospace" fontWeight="bold" fill="#1e293b">
          WAREHOUSE GROUND PLAN - {warehouse.projectName.toUpperCase()}
        </text>
        <text x={warehouse.length / 2} y={-margin * 0.55 + fontSize.subtitle * 1.3}
          textAnchor="middle" fontSize={fontSize.subtitle} fontFamily="Courier New, monospace" fill="#64748b">
          {formatDimension(warehouse.length, unit)} x {formatDimension(warehouse.width, unit)} x {formatDimension(warehouse.height, unit)} {unit}
        </text>
      </svg>

      {/* Empty state */}
      {placements.length === 0 && !placingRackTypeId && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-white/90 rounded-xl shadow-lg p-8 text-center max-w-md pointer-events-auto">
            <div className="text-4xl mb-3">&#128230;</div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">No Racks Placed</h3>
            <p className="text-sm text-gray-500 mb-4">
              Drag a rack type from the palette on the left, or click <strong>Auto Layout</strong> to automatically generate a rack layout.
            </p>
            <button
              onClick={onAutoLayout}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors"
            >
              Auto Layout Racks
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Toolbar button helper ───
function ToolBtn({ title, onClick, disabled, children }: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      disabled={disabled}
      className="p-1.5 rounded hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
    >
      <svg className="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        {children}
      </svg>
    </button>
  );
}
