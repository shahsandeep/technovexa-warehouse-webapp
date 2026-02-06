import { useRef, useState, useCallback } from 'react';
import { useWarehouseStore } from './store/useWarehouseStore';
import { WarehouseForm } from './components/inputs/WarehouseForm';
import { PalletForm } from './components/inputs/PalletForm';
import { RackTypeForm } from './components/inputs/RackTypeForm';
import { FloorPlan } from './components/drawings/FloorPlan';
import { RackElevation } from './components/drawings/RackElevation';
import { RackSideView } from './components/drawings/RackSideView';
import { StorageTable } from './components/StorageTable';
import { exportToPDF } from './utils/pdfExport';

type Tab = 'plan' | 'elevations' | 'table';

function App() {
  const store = useWarehouseStore();
  const [activeTab, setActiveTab] = useState<Tab>('plan');
  const [exporting, setExporting] = useState(false);

  const floorPlanRef = useRef<SVGSVGElement>(null);
  const elevationRefs = useRef<Map<string, SVGSVGElement>>(new Map());
  const sideViewRef = useRef<SVGSVGElement>(null);

  const setElevationRef = useCallback((id: string) => (el: SVGSVGElement | null) => {
    if (el) {
      elevationRefs.current.set(id, el);
    } else {
      elevationRefs.current.delete(id);
    }
  }, []);

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      await exportToPDF({
        warehouse: store.warehouse,
        pallet: store.pallet,
        calculations: store.calculations,
        grandTotal: store.grandTotalPallets,
        floorPlanSvg: floorPlanRef.current,
        elevationSvgs: elevationRefs.current,
        sideViewSvg: sideViewRef.current,
      });
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('PDF export failed. Check console for details.');
    }
    setExporting(false);
  };

  const tabClass = (tab: Tab) =>
    `px-4 py-2 text-sm font-medium transition-colors ${
      activeTab === tab
        ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
    }`;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-500 rounded flex items-center justify-center text-xs font-bold">WP</div>
          <div>
            <h1 className="text-base font-bold tracking-wide">AI Warehouse Ground Planner</h1>
            <p className="text-xs text-slate-400">Engineering-grade warehouse rack planning & PDF output</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={store.autoLayout}
            className="px-4 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded transition-colors"
          >
            Auto Layout Racks
          </button>
          <button
            onClick={handleExportPDF}
            disabled={exporting}
            className="px-4 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors disabled:opacity-50"
          >
            {exporting ? 'Generating PDF...' : 'Export PDF'}
          </button>
        </div>
      </header>

      <div className="flex h-[calc(100vh-52px)]">
        {/* Left sidebar - inputs */}
        <aside className="w-80 bg-gray-50 border-r border-gray-200 overflow-y-auto p-4 space-y-4 flex-shrink-0">
          <WarehouseForm
            warehouse={store.warehouse}
            onChange={store.setWarehouse}
          />

          <PalletForm
            pallet={store.pallet}
            unit={store.warehouse.unit}
            onChange={store.setPallet}
          />

          <RackTypeForm
            rackTypes={store.rackTypes}
            pallet={store.pallet}
            unit={store.warehouse.unit}
            onAdd={store.addRackType}
            onUpdate={store.updateRackType}
            onRemove={store.removeRackType}
          />

          {/* Gangway controls */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full" />
                Gangways
              </h3>
              <button
                onClick={store.addGangway}
                className="text-xs px-2 py-1 bg-orange-500 text-white rounded hover:bg-orange-600 transition-colors"
              >
                + Add
              </button>
            </div>
            {store.gangways.map((g) => (
              <div key={g.id} className="flex items-center gap-2 mb-2 text-xs">
                <input
                  type="text"
                  value={g.label}
                  onChange={(e) => store.updateGangway(g.id, { label: e.target.value })}
                  className="flex-1 px-2 py-1 border border-gray-300 rounded text-xs"
                  placeholder="Label"
                />
                <input
                  type="number"
                  value={g.x}
                  onChange={(e) => store.updateGangway(g.id, { x: Number(e.target.value) })}
                  className="w-16 px-2 py-1 border border-gray-300 rounded text-xs"
                  placeholder="X"
                />
                <input
                  type="number"
                  value={g.width}
                  onChange={(e) => store.updateGangway(g.id, { width: Number(e.target.value) })}
                  className="w-16 px-2 py-1 border border-gray-300 rounded text-xs"
                  placeholder="W"
                />
                <button
                  onClick={() => store.removeGangway(g.id)}
                  className="text-red-500 hover:text-red-700"
                >
                  x
                </button>
              </div>
            ))}
          </div>

          {/* Entry points */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-2">
                <span className="w-2 h-2 bg-red-500 rounded-full" />
                Entry/Exit Points
              </h3>
              <button
                onClick={() => store.addEntryPoint('bottom')}
                className="text-xs px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
              >
                + Add
              </button>
            </div>
            {store.entryPoints.map((ep) => (
              <div key={ep.id} className="flex items-center gap-2 mb-2 text-xs">
                <input
                  type="text"
                  value={ep.label}
                  onChange={(e) => store.updateEntryPoint(ep.id, { label: e.target.value })}
                  className="flex-1 px-2 py-1 border border-gray-300 rounded text-xs"
                />
                <select
                  value={ep.wall}
                  onChange={(e) => store.updateEntryPoint(ep.id, { wall: e.target.value as 'top' | 'bottom' | 'left' | 'right' })}
                  className="px-2 py-1 border border-gray-300 rounded text-xs bg-white"
                >
                  <option value="top">Top</option>
                  <option value="bottom">Bottom</option>
                  <option value="left">Left</option>
                  <option value="right">Right</option>
                </select>
                <input
                  type="number"
                  value={ep.position}
                  onChange={(e) => store.updateEntryPoint(ep.id, { position: Number(e.target.value) })}
                  className="w-16 px-2 py-1 border border-gray-300 rounded text-xs"
                />
                <button
                  onClick={() => store.removeEntryPoint(ep.id)}
                  className="text-red-500 hover:text-red-700"
                >
                  x
                </button>
              </div>
            ))}
          </div>

          {/* Quick stats */}
          <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg p-4 text-white">
            <h3 className="text-xs font-semibold uppercase tracking-wide mb-2 opacity-80">Summary</h3>
            <div className="text-2xl font-bold mb-1">{store.grandTotalPallets} Pallets</div>
            <div className="text-xs opacity-80">
              {store.placements.length} rack rows | {store.rackTypes.length} rack types
            </div>
          </div>
        </aside>

        {/* Main content area */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-gray-200 bg-gray-50">
            <button onClick={() => setActiveTab('plan')} className={tabClass('plan')}>
              Floor Plan
            </button>
            <button onClick={() => setActiveTab('elevations')} className={tabClass('elevations')}>
              Rack Elevations
            </button>
            <button onClick={() => setActiveTab('table')} className={tabClass('table')}>
              Storage Details
            </button>
          </div>

          {/* Drawing area */}
          <div className="flex-1 overflow-auto p-4 bg-gray-100">
            {activeTab === 'plan' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-2 inline-block">
                <FloorPlan
                  ref={floorPlanRef}
                  warehouse={store.warehouse}
                  pallet={store.pallet}
                  rackTypes={store.rackTypes}
                  placements={store.placements}
                  gangways={store.gangways}
                  entryPoints={store.entryPoints}
                  width={1100}
                  height={700}
                />
              </div>
            )}

            {activeTab === 'elevations' && (
              <div className="space-y-4">
                {store.rackTypes.map((rt) => (
                  <div key={rt.id} className="flex gap-4 flex-wrap">
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-2">
                      <RackElevation
                        ref={setElevationRef(rt.id)}
                        rackType={rt}
                        pallet={store.pallet}
                        unit={store.warehouse.unit}
                        loadCapacity={store.pallet.loadCapacity}
                        width={600}
                        height={400}
                      />
                    </div>
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-2">
                      <RackSideView
                        ref={rt.id === store.rackTypes[0]?.id ? sideViewRef : undefined}
                        rackType={rt}
                        pallet={store.pallet}
                        unit={store.warehouse.unit}
                        width={350}
                        height={400}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'table' && (
              <div className="max-w-4xl">
                <StorageTable
                  calculations={store.calculations}
                  grandTotal={store.grandTotalPallets}
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
