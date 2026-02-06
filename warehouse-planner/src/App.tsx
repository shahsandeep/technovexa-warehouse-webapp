import { useRef, useState, useCallback } from 'react';
import { useWarehouseStore } from './store/useWarehouseStore';
import { LoginPage } from './components/LoginPage';
import { WarehouseForm } from './components/inputs/WarehouseForm';
import { PalletForm } from './components/inputs/PalletForm';
import { RackTypeForm } from './components/inputs/RackTypeForm';
import { InteractiveFloorPlan } from './components/InteractiveFloorPlan';
import { PropertyPanel } from './components/PropertyPanel';
import { FloorPlan } from './components/drawings/FloorPlan';
import { RackElevation } from './components/drawings/RackElevation';
import { RackSideView } from './components/drawings/RackSideView';
import { StorageTable } from './components/StorageTable';
import { exportToPDF } from './utils/pdfExport';

type Tab = 'plan' | 'elevations' | 'table';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const store = useWarehouseStore();
  const [activeTab, setActiveTab] = useState<Tab>('plan');
  const [exporting, setExporting] = useState(false);
  const [placingRackTypeId, setPlacingRackTypeId] = useState<string | null>(null);
  const [leftCollapsed, setLeftCollapsed] = useState(false);

  // Refs for PDF export (hidden SVGs)
  const floorPlanRef = useRef<SVGSVGElement>(null);
  const elevationRefs = useRef<Map<string, SVGSVGElement>>(new Map());
  const sideViewRefs = useRef<Map<string, SVGSVGElement>>(new Map());

  const setElevationRef = useCallback((id: string) => (el: SVGSVGElement | null) => {
    if (el) {
      elevationRefs.current.set(id, el);
    } else {
      elevationRefs.current.delete(id);
    }
  }, []);

  const setSideViewRef = useCallback((id: string) => (el: SVGSVGElement | null) => {
    if (el) {
      sideViewRefs.current.set(id, el);
    } else {
      sideViewRefs.current.delete(id);
    }
  }, []);

  const handleExportPDF = async () => {
    setExporting(true);
    try {
      await exportToPDF({
        warehouse: store.warehouse,
        pallet: store.pallet,
        rackTypes: store.rackTypes,
        placements: store.placements,
        calculations: store.calculations,
        grandTotal: store.grandTotalPallets,
        floorPlanSvg: floorPlanRef.current,
        elevationSvgs: elevationRefs.current,
        sideViewSvgs: sideViewRefs.current,
      });
    } catch (err) {
      console.error('PDF export failed:', err);
      alert('PDF export failed. Check console for details.');
    }
    setExporting(false);
  };

  const handleAutoLayout = useCallback(() => {
    store.autoLayout();
  }, [store.autoLayout]);

  const selectedPlacement = store.selectedPlacementId
    ? store.placements.find((p) => p.id === store.selectedPlacementId)
    : null;
  const selectedRackType = selectedPlacement
    ? store.rackTypes.find((rt) => rt.id === selectedPlacement.rackTypeId)
    : null;

  const tabClass = (tab: Tab) =>
    `px-4 py-2 text-sm font-medium transition-colors ${
      activeTab === tab
        ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
    }`;

  if (!isAuthenticated) {
    return <LoginPage onLogin={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header */}
      <header className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between shadow-lg flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 bg-blue-500 rounded flex items-center justify-center text-[10px] font-bold">WP</div>
          <div>
            <h1 className="text-sm font-bold tracking-wide">Technovexa Warehouse Planner</h1>
            <p className="text-[10px] text-slate-400">Drag, drop & plan your warehouse racks visually</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportPDF}
            disabled={exporting}
            className="px-3 py-1 text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors disabled:opacity-50"
          >
            {exporting ? 'Generating...' : 'Export PDF'}
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar */}
        <aside className={`${leftCollapsed ? 'w-0' : 'w-72'} flex-shrink-0 bg-gray-50 border-r border-gray-200 overflow-y-auto overflow-x-hidden transition-all duration-200`}>
          <div className="p-3 space-y-3">
            {/* Rack Palette - prominent at top */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 4a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V4z" />
                  </svg>
                  Rack Palette
                </h3>
                <button
                  onClick={store.addRackType}
                  className="text-[10px] px-2 py-0.5 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
                >
                  + Type
                </button>
              </div>
              <p className="text-[10px] text-gray-400 mb-2">Click to place or drag onto canvas</p>
              <div className="space-y-1.5">
                {store.rackTypes.map((rt) => (
                  <div
                    key={rt.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/rack-type-id', rt.id);
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onClick={() => setPlacingRackTypeId(placingRackTypeId === rt.id ? null : rt.id)}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors border ${
                      placingRackTypeId === rt.id
                        ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-300'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="w-5 h-5 rounded-sm flex-shrink-0" style={{ backgroundColor: rt.color + '30', border: `2px solid ${rt.color}` }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold truncate">Type {rt.name}</div>
                      <div className="text-[10px] text-gray-400">{rt.bayWidth}x{rt.rackDepth} | {rt.levels}L</div>
                    </div>
                    {placingRackTypeId === rt.id && (
                      <span className="text-[9px] bg-blue-500 text-white px-1.5 py-0.5 rounded-full font-semibold">PLACING</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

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

            {/* Gangways */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-orange-500 rounded-full" />
                  Gangways
                </h3>
                <button onClick={store.addGangway} className="text-[10px] px-2 py-0.5 bg-orange-500 text-white rounded hover:bg-orange-600 transition-colors">
                  + Add
                </button>
              </div>
              {store.gangways.map((g) => (
                <div key={g.id} className="flex items-center gap-1.5 mb-1.5 text-[10px]">
                  <input type="text" value={g.label} onChange={(e) => store.updateGangway(g.id, { label: e.target.value })}
                    className="flex-1 px-1.5 py-0.5 border border-gray-300 rounded text-[10px]" placeholder="Label" />
                  <input type="number" value={g.x} onChange={(e) => store.updateGangway(g.id, { x: Number(e.target.value) })}
                    className="w-14 px-1.5 py-0.5 border border-gray-300 rounded text-[10px]" placeholder="X" />
                  <input type="number" value={g.width} onChange={(e) => store.updateGangway(g.id, { width: Number(e.target.value) })}
                    className="w-14 px-1.5 py-0.5 border border-gray-300 rounded text-[10px]" placeholder="W" />
                  <button onClick={() => store.removeGangway(g.id)} className="text-red-500 hover:text-red-700 text-xs">x</button>
                </div>
              ))}
            </div>

            {/* Entry points */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-red-500 rounded-full" />
                  Entry/Exit
                </h3>
                <button onClick={() => store.addEntryPoint('bottom')} className="text-[10px] px-2 py-0.5 bg-red-500 text-white rounded hover:bg-red-600 transition-colors">
                  + Add
                </button>
              </div>
              {store.entryPoints.map((ep) => (
                <div key={ep.id} className="flex items-center gap-1.5 mb-1.5 text-[10px]">
                  <input type="text" value={ep.label} onChange={(e) => store.updateEntryPoint(ep.id, { label: e.target.value })}
                    className="flex-1 px-1.5 py-0.5 border border-gray-300 rounded text-[10px]" />
                  <select value={ep.wall} onChange={(e) => store.updateEntryPoint(ep.id, { wall: e.target.value as 'top' | 'bottom' | 'left' | 'right' })}
                    className="px-1.5 py-0.5 border border-gray-300 rounded text-[10px] bg-white">
                    <option value="top">T</option><option value="bottom">B</option>
                    <option value="left">L</option><option value="right">R</option>
                  </select>
                  <input type="number" value={ep.position} onChange={(e) => store.updateEntryPoint(ep.id, { position: Number(e.target.value) })}
                    className="w-14 px-1.5 py-0.5 border border-gray-300 rounded text-[10px]" />
                  <button onClick={() => store.removeEntryPoint(ep.id)} className="text-red-500 hover:text-red-700 text-xs">x</button>
                </div>
              ))}
            </div>

            {/* Stats */}
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-lg p-3 text-white">
              <h3 className="text-[10px] font-semibold uppercase tracking-wide mb-1 opacity-80">Summary</h3>
              <div className="text-xl font-bold">{store.grandTotalPallets} Pallets</div>
              <div className="text-[10px] opacity-80">
                {store.placements.length} rack rows | {store.rackTypes.length} types
              </div>
            </div>
          </div>
        </aside>

        {/* Sidebar toggle */}
        <button
          onClick={() => setLeftCollapsed(!leftCollapsed)}
          className="flex-shrink-0 w-5 bg-gray-200 hover:bg-gray-300 flex items-center justify-center transition-colors border-r border-gray-300"
          title={leftCollapsed ? 'Show sidebar' : 'Hide sidebar'}
        >
          <svg className={`w-3 h-3 text-gray-500 transition-transform ${leftCollapsed ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Main content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-gray-200 bg-gray-50 flex-shrink-0">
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

          {/* Content */}
          <div className="flex-1 overflow-hidden flex">
            <div className="flex-1 overflow-auto">
              {activeTab === 'plan' && (
                <InteractiveFloorPlan
                  warehouse={store.warehouse}
                  pallet={store.pallet}
                  rackTypes={store.rackTypes}
                  placements={store.placements}
                  gangways={store.gangways}
                  entryPoints={store.entryPoints}
                  selectedId={store.selectedPlacementId}
                  placingRackTypeId={placingRackTypeId}
                  onSelect={store.setSelectedPlacementId}
                  onUpdatePlacement={store.updatePlacement}
                  onAddPlacement={store.addPlacement}
                  onRemovePlacement={store.removePlacement}
                  onDuplicatePlacement={store.duplicatePlacement}
                  onRotatePlacement={store.rotatePlacement}
                  onPushHistory={store.pushHistory}
                  onCancelPlacing={() => setPlacingRackTypeId(null)}
                  onUndo={store.undo}
                  onRedo={store.redo}
                  canUndo={store.canUndo}
                  canRedo={store.canRedo}
                  onAutoLayout={handleAutoLayout}
                />
              )}

              {activeTab === 'elevations' && (
                <div className="p-4 space-y-4">
                  {store.rackTypes.map((rt) => (
                    <div key={rt.id} className="flex gap-4 flex-wrap">
                      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-2">
                        <RackElevation
                          rackType={rt}
                          pallet={store.pallet}
                          unit={store.warehouse.unit}
                          loadCapacity={store.pallet.loadCapacity}
                          warehouseHeight={store.warehouse.height}
                          width={600}
                          height={420}
                        />
                      </div>
                      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-2">
                        <RackSideView
                          rackType={rt}
                          pallet={store.pallet}
                          unit={store.warehouse.unit}
                          width={350}
                          height={420}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'table' && (
                <div className="p-4 max-w-4xl">
                  <StorageTable
                    calculations={store.calculations}
                    grandTotal={store.grandTotalPallets}
                  />
                </div>
              )}
            </div>

            {/* Right panel - Properties */}
            {activeTab === 'plan' && selectedPlacement && selectedRackType && (
              <aside className="w-60 flex-shrink-0 bg-white border-l border-gray-200 overflow-y-auto">
                <PropertyPanel
                  placement={selectedPlacement}
                  rackType={selectedRackType}
                  pallet={store.pallet}
                  unit={store.warehouse.unit}
                  onUpdate={store.updatePlacement}
                  onDuplicate={store.duplicatePlacement}
                  onRemove={store.removePlacement}
                  onRotate={store.rotatePlacement}
                  onPushHistory={store.pushHistory}
                  onDeselect={() => store.setSelectedPlacementId(null)}
                />
              </aside>
            )}
          </div>
        </main>
      </div>

      {/* Hidden SVGs for PDF export - always rendered */}
      <div className="hidden">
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
        {store.rackTypes.map((rt) => (
          <div key={`pdf-${rt.id}`}>
            <RackElevation
              ref={setElevationRef(rt.id)}
              rackType={rt}
              pallet={store.pallet}
              unit={store.warehouse.unit}
              loadCapacity={store.pallet.loadCapacity}
              warehouseHeight={store.warehouse.height}
              width={700}
              height={500}
            />
            <RackSideView
              ref={setSideViewRef(rt.id)}
              rackType={rt}
              pallet={store.pallet}
              unit={store.warehouse.unit}
              width={420}
              height={500}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
