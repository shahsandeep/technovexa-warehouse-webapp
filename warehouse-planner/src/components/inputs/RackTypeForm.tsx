import type { RackType, PalletConfig, Unit } from '../../types';
import { RACK_COLORS } from '../../types';

interface Props {
  rackTypes: RackType[];
  pallet: PalletConfig;
  unit: Unit;
  onAdd: () => void;
  onUpdate: (id: string, updates: Partial<RackType>) => void;
  onRemove: (id: string) => void;
}

export function RackTypeForm({ rackTypes, pallet, unit, onAdd, onUpdate, onRemove }: Props) {
  const unitLabel = unit === 'mm' ? 'mm' : unit === 'm' ? 'm' : 'ft';

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-2">
          <span className="w-2 h-2 bg-purple-500 rounded-full" />
          Rack Types
        </h3>
        <button
          onClick={onAdd}
          className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
        >
          + Add Type
        </button>
      </div>

      <div className="space-y-3">
        {rackTypes.map((rt) => {
          const palletsPerLevel = Math.floor(rt.bayWidth / pallet.width);
          const palletsPerRack = palletsPerLevel * rt.levels;

          return (
            <div key={rt.id} className="border border-gray-200 rounded-md p-3 relative">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className="w-4 h-4 rounded"
                  style={{ backgroundColor: rt.color }}
                />
                <span className="text-sm font-semibold">Type {rt.name}</span>
                {rackTypes.length > 1 && (
                  <button
                    onClick={() => onRemove(rt.id)}
                    className="ml-auto text-xs text-red-500 hover:text-red-700"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 mb-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">Name</label>
                  <input
                    type="text"
                    value={rt.name}
                    onChange={(e) => onUpdate(rt.id, { name: e.target.value })}
                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">Color</label>
                  <select
                    value={rt.color}
                    onChange={(e) => onUpdate(rt.id, { color: e.target.value })}
                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 outline-none bg-white"
                  >
                    {RACK_COLORS.map((c) => (
                      <option key={c} value={c} style={{ color: c }}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">
                    Bay W ({unitLabel})
                  </label>
                  <input
                    type="number"
                    value={rt.bayWidth}
                    onChange={(e) => onUpdate(rt.id, { bayWidth: Number(e.target.value) })}
                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">
                    Depth ({unitLabel})
                  </label>
                  <input
                    type="number"
                    value={rt.rackDepth}
                    onChange={(e) => onUpdate(rt.id, { rackDepth: Number(e.target.value) })}
                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-0.5">Levels</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={rt.levels}
                    onChange={(e) => onUpdate(rt.id, { levels: Number(e.target.value) })}
                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Auto-calculated summary */}
              <div className="bg-gray-50 rounded p-2 text-xs text-gray-600 space-y-0.5">
                <div className="flex justify-between">
                  <span>Pallets per level:</span>
                  <span className="font-semibold text-gray-800">{palletsPerLevel}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pallets per rack (1 bay):</span>
                  <span className="font-semibold text-gray-800">{palletsPerRack}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
