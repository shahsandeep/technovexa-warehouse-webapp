import type { WarehouseConfig, Unit } from '../../types';

interface Props {
  warehouse: WarehouseConfig;
  onChange: (w: WarehouseConfig) => void;
}

export function WarehouseForm({ warehouse, onChange }: Props) {
  const update = (key: keyof WarehouseConfig, value: string | number) => {
    onChange({ ...warehouse, [key]: value });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3 flex items-center gap-2">
        <span className="w-2 h-2 bg-blue-500 rounded-full" />
        Warehouse Details
      </h3>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Project Name</label>
          <input
            type="text"
            value={warehouse.projectName}
            onChange={(e) => update('projectName', e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Length</label>
            <input
              type="number"
              value={warehouse.length}
              onChange={(e) => update('length', Number(e.target.value))}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Width</label>
            <input
              type="number"
              value={warehouse.width}
              onChange={(e) => update('width', Number(e.target.value))}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Clear Height</label>
            <input
              type="number"
              value={warehouse.clearHeight}
              onChange={(e) => update('clearHeight', Number(e.target.value))}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Units</label>
            <select
              value={warehouse.unit}
              onChange={(e) => update('unit', e.target.value as Unit)}
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
            >
              <option value="mm">Millimeters (mm)</option>
              <option value="m">Meters (m)</option>
              <option value="ft">Feet (ft)</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
