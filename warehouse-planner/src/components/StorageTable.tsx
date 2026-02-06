import type { RackCalculation } from '../types';

interface Props {
  calculations: RackCalculation[];
  grandTotal: number;
}

export function StorageTable({ calculations, grandTotal }: Props) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3 flex items-center gap-2">
        <span className="w-2 h-2 bg-amber-500 rounded-full" />
        Pallet Storage Details
      </h3>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-slate-800 text-white">
              <th className="px-3 py-2 text-left font-medium">SL No</th>
              <th className="px-3 py-2 text-left font-medium">Rack Name</th>
              <th className="px-3 py-2 text-center font-medium">Rack Qty</th>
              <th className="px-3 py-2 text-center font-medium">Total Bays</th>
              <th className="px-3 py-2 text-center font-medium">Levels/Rack</th>
              <th className="px-3 py-2 text-center font-medium">Pallets/Level</th>
              <th className="px-3 py-2 text-center font-medium">Pallets/Rack</th>
              <th className="px-3 py-2 text-center font-medium">Total Pallets</th>
            </tr>
          </thead>
          <tbody>
            {calculations.map((calc, idx) => (
              <tr key={calc.rackTypeId} className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                <td className="px-3 py-1.5 border border-slate-200">{idx + 1}</td>
                <td className="px-3 py-1.5 border border-slate-200 font-semibold">{calc.rackName}</td>
                <td className="px-3 py-1.5 border border-slate-200 text-center">{calc.rackQuantity}</td>
                <td className="px-3 py-1.5 border border-slate-200 text-center">{calc.totalBays}</td>
                <td className="px-3 py-1.5 border border-slate-200 text-center">{calc.levelsPerRack}</td>
                <td className="px-3 py-1.5 border border-slate-200 text-center">{calc.palletsPerLevel}</td>
                <td className="px-3 py-1.5 border border-slate-200 text-center">{calc.palletsPerRack}</td>
                <td className="px-3 py-1.5 border border-slate-200 text-center font-semibold">{calc.totalPallets}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-800 text-white font-bold">
              <td colSpan={7} className="px-3 py-2 text-right">GRAND TOTAL</td>
              <td className="px-3 py-2 text-center text-lg">{grandTotal}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {calculations.length === 0 && (
        <p className="text-xs text-gray-400 mt-2 text-center">
          Add rack placements using Auto Layout to see calculations
        </p>
      )}
    </div>
  );
}
