import type { RackType, RackPlacement, PalletConfig, Unit } from '../types';
import { formatDimension } from '../utils/geometry';

interface Props {
  placement: RackPlacement;
  rackType: RackType;
  pallet: PalletConfig;
  unit: Unit;
  onUpdate: (id: string, updates: Partial<RackPlacement>) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
  onRotate: (id: string) => void;
  onPushHistory: () => void;
  onDeselect: () => void;
}

export function PropertyPanel({
  placement, rackType, pallet, unit,
  onUpdate, onDuplicate, onRemove, onRotate, onPushHistory, onDeselect,
}: Props) {
  const palletsPerLevel = Math.floor(rackType.bayWidth / pallet.width);
  const totalPallets = placement.bays * palletsPerLevel * rackType.levels;
  const totalW = rackType.bayWidth * placement.bays;
  const rw = placement.rotation === 90 ? rackType.rackDepth : totalW;
  const rh = placement.rotation === 90 ? totalW : rackType.rackDepth;

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-2">
          <div className="w-3 h-3 rounded" style={{ backgroundColor: rackType.color }} />
          Rack Properties
        </h3>
        <button onClick={onDeselect} className="text-gray-400 hover:text-gray-600 text-lg leading-none">&times;</button>
      </div>

      <div className="bg-gray-50 rounded-lg p-3 space-y-2">
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Type</span>
          <span className="font-semibold text-gray-800">{rackType.name}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Rotation</span>
          <span className="font-semibold text-gray-800">{placement.rotation}°</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">Footprint</span>
          <span className="font-semibold text-gray-800">
            {formatDimension(rw, unit)} x {formatDimension(rh, unit)} {unit}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Bays</label>
          <input
            type="number"
            min={1}
            max={50}
            value={placement.bays}
            onChange={(e) => {
              onUpdate(placement.id, { bays: Math.max(1, Number(e.target.value)) });
              onPushHistory();
            }}
            className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">X ({unit})</label>
            <input
              type="number"
              value={Math.round(placement.x)}
              onChange={(e) => {
                onUpdate(placement.id, { x: Number(e.target.value) });
                onPushHistory();
              }}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Y ({unit})</label>
            <input
              type="number"
              value={Math.round(placement.y)}
              onChange={(e) => {
                onUpdate(placement.id, { y: Number(e.target.value) });
                onPushHistory();
              }}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Computed stats */}
      <div className="bg-blue-50 rounded-lg p-3 space-y-1">
        <div className="flex justify-between text-xs">
          <span className="text-blue-600">Levels</span>
          <span className="font-semibold text-blue-800">{rackType.levels}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-blue-600">Pallets/Level</span>
          <span className="font-semibold text-blue-800">{palletsPerLevel}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-blue-600">Total Pallets</span>
          <span className="font-bold text-blue-900 text-sm">{totalPallets}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <button
          onClick={() => { onRotate(placement.id); onPushHistory(); }}
          className="w-full px-3 py-1.5 text-xs font-medium bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-md transition-colors flex items-center justify-center gap-1"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.49 9A9 9 0 005.64 5.64L4 9m16 6l-1.64 3.36A9 9 0 013.51 15" />
          </svg>
          Rotate 90°
        </button>
        <button
          onClick={() => { onDuplicate(placement.id); onPushHistory(); }}
          className="w-full px-3 py-1.5 text-xs font-medium bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md transition-colors flex items-center justify-center gap-1"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Duplicate
        </button>
        <button
          onClick={() => { onRemove(placement.id); onPushHistory(); }}
          className="w-full px-3 py-1.5 text-xs font-medium bg-red-50 hover:bg-red-100 text-red-600 rounded-md transition-colors flex items-center justify-center gap-1"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Delete
        </button>
      </div>
    </div>
  );
}
