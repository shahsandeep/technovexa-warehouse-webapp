import type { PalletConfig, Unit } from '../../types';

interface Props {
  pallet: PalletConfig;
  unit: Unit;
  onChange: (p: PalletConfig) => void;
}

export function PalletForm({ pallet, unit, onChange }: Props) {
  const update = (key: keyof PalletConfig, value: number) => {
    onChange({ ...pallet, [key]: value });
  };

  const unitLabel = unit === 'mm' ? 'mm' : unit === 'm' ? 'm' : 'ft';

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3 flex items-center gap-2">
        <span className="w-2 h-2 bg-green-500 rounded-full" />
        Pallet (Article) Details
      </h3>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Depth ({unitLabel})
          </label>
          <input
            type="number"
            value={pallet.depth}
            onChange={(e) => update('depth', Number(e.target.value))}
            className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Width ({unitLabel})
          </label>
          <input
            type="number"
            value={pallet.width}
            onChange={(e) => update('width', Number(e.target.value))}
            className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">
            Height ({unitLabel})
          </label>
          <input
            type="number"
            value={pallet.height}
            onChange={(e) => update('height', Number(e.target.value))}
            className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Load Capacity (kg)</label>
          <input
            type="number"
            value={pallet.loadCapacity}
            onChange={(e) => update('loadCapacity', Number(e.target.value))}
            className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
      </div>
    </div>
  );
}
