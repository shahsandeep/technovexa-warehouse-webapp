import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type {
  WarehouseConfig,
  PalletConfig,
  RackType,
  RackPlacement,
  Gangway,
  EntryPoint,
  RackCalculation,
} from '../types';
import {
  DEFAULT_WAREHOUSE,
  DEFAULT_PALLET,
  RACK_COLORS,
  calcAutoLevels,
} from '../types';

export function useWarehouseStore() {
  const [warehouse, setWarehouse] = useState<WarehouseConfig>(DEFAULT_WAREHOUSE);
  const [pallet, setPallet] = useState<PalletConfig>(DEFAULT_PALLET);

  // Auto-calculate levels from warehouse height + pallet height
  const autoLevels = useMemo(
    () => calcAutoLevels(warehouse.height, pallet.height),
    [warehouse.height, pallet.height]
  );

  const [rackTypes, setRackTypes] = useState<RackType[]>([
    {
      id: uuidv4(),
      name: 'A',
      bayWidth: 2700,
      rackDepth: 1000,
      levels: calcAutoLevels(DEFAULT_WAREHOUSE.height, DEFAULT_PALLET.height),
      color: RACK_COLORS[0],
    },
  ]);
  const [placements, setPlacements] = useState<RackPlacement[]>([]);
  const [gangways, setGangways] = useState<Gangway[]>([]);
  const [entryPoints, setEntryPoints] = useState<EntryPoint[]>([]);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null);

  // ─── Undo/Redo ───
  const historyRef = useRef<{ entries: RackPlacement[][]; index: number }>({ entries: [], index: -1 });
  const [historyVersion, setHistoryVersion] = useState(0);
  const placementsRef = useRef(placements);
  placementsRef.current = placements;

  const pushHistory = useCallback(() => {
    const h = historyRef.current;
    const snapshot = placementsRef.current.map((p) => ({ ...p }));
    h.entries = h.entries.slice(0, h.index + 1);
    h.entries.push(snapshot);
    h.index = h.entries.length - 1;
    if (h.entries.length > 50) {
      h.entries.shift();
      h.index--;
    }
    setHistoryVersion((v) => v + 1);
  }, []);

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (h.index > 0) {
      h.index--;
      setPlacements(h.entries[h.index].map((p) => ({ ...p })));
      setHistoryVersion((v) => v + 1);
    }
  }, []);

  const redo = useCallback(() => {
    const h = historyRef.current;
    if (h.index < h.entries.length - 1) {
      h.index++;
      setPlacements(h.entries[h.index].map((p) => ({ ...p })));
      setHistoryVersion((v) => v + 1);
    }
  }, []);

  // Reference historyVersion in render to make canUndo/canRedo reactive
  void historyVersion;
  const canUndo = historyRef.current.index > 0;
  const canRedo = historyRef.current.index < historyRef.current.entries.length - 1;

  // Initialize history when placements first appear
  const historyInitialized = useRef(false);
  useEffect(() => {
    if (!historyInitialized.current && placements.length > 0) {
      historyInitialized.current = true;
      historyRef.current = {
        entries: [placements.map((p) => ({ ...p }))],
        index: 0,
      };
      setHistoryVersion((v) => v + 1);
    }
  }, [placements]);

  // When warehouse height or pallet height changes, update all rack type levels
  const prevAutoLevels = useRef(autoLevels);
  useEffect(() => {
    if (prevAutoLevels.current !== autoLevels) {
      prevAutoLevels.current = autoLevels;
      setRackTypes((prev) =>
        prev.map((rt) => ({ ...rt, levels: autoLevels }))
      );
    }
  }, [autoLevels]);

  const addRackType = useCallback(() => {
    const nextLetter = String.fromCharCode(65 + rackTypes.length);
    const colorIndex = rackTypes.length % RACK_COLORS.length;
    setRackTypes((prev) => [
      ...prev,
      {
        id: uuidv4(),
        name: nextLetter,
        bayWidth: 2700,
        rackDepth: 1000,
        levels: autoLevels,
        color: RACK_COLORS[colorIndex],
      },
    ]);
  }, [rackTypes.length, autoLevels]);

  const updateRackType = useCallback((id: string, updates: Partial<RackType>) => {
    setRackTypes((prev) =>
      prev.map((rt) => (rt.id === id ? { ...rt, ...updates } : rt))
    );
  }, []);

  const removeRackType = useCallback((id: string) => {
    setRackTypes((prev) => prev.filter((rt) => rt.id !== id));
    setPlacements((prev) => prev.filter((p) => p.rackTypeId !== id));
  }, []);

  const addPlacement = useCallback(
    (rackTypeId: string, x: number, y: number, bays: number = 1, rotation: number = 0) => {
      const id = uuidv4();
      setPlacements((prev) => [
        ...prev,
        { id, rackTypeId, x, y, rotation, bays },
      ]);
      return id;
    },
    []
  );

  const updatePlacement = useCallback(
    (id: string, updates: Partial<RackPlacement>) => {
      setPlacements((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
      );
    },
    []
  );

  const removePlacement = useCallback((id: string) => {
    setPlacements((prev) => prev.filter((p) => p.id !== id));
    setSelectedPlacementId((sel) => (sel === id ? null : sel));
  }, []);

  const duplicatePlacement = useCallback((id: string) => {
    setPlacements((prev) => {
      const source = prev.find((p) => p.id === id);
      if (!source) return prev;
      const newId = uuidv4();
      const newPlacement: RackPlacement = {
        ...source,
        id: newId,
        x: source.x + 500,
        y: source.y + 500,
      };
      setTimeout(() => setSelectedPlacementId(newId), 0);
      return [...prev, newPlacement];
    });
  }, []);

  const rotatePlacement = useCallback((id: string) => {
    setPlacements((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotation: p.rotation === 0 ? 90 : 0 } : p))
    );
  }, []);

  const addGangway = useCallback(() => {
    setGangways((prev) => [
      ...prev,
      {
        id: uuidv4(),
        x: warehouse.length * 0.3,
        y: 0,
        width: 3000,
        height: warehouse.width,
        label: `Aisle ${prev.length + 1}`,
      },
    ]);
  }, [warehouse]);

  const updateGangway = useCallback((id: string, updates: Partial<Gangway>) => {
    setGangways((prev) =>
      prev.map((g) => (g.id === id ? { ...g, ...updates } : g))
    );
  }, []);

  const removeGangway = useCallback((id: string) => {
    setGangways((prev) => prev.filter((g) => g.id !== id));
  }, []);

  const addEntryPoint = useCallback(
    (wall: EntryPoint['wall'] = 'bottom') => {
      setEntryPoints((prev) => [
        ...prev,
        {
          id: uuidv4(),
          wall,
          position: wall === 'top' || wall === 'bottom'
            ? warehouse.length / 2
            : warehouse.width / 2,
          width: 4000,
          label: `Entry ${prev.length + 1}`,
        },
      ]);
    },
    [warehouse]
  );

  const updateEntryPoint = useCallback(
    (id: string, updates: Partial<EntryPoint>) => {
      setEntryPoints((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...updates } : e))
      );
    },
    []
  );

  const removeEntryPoint = useCallback((id: string) => {
    setEntryPoints((prev) => prev.filter((e) => e.id !== id));
  }, []);

  // Auto-calculate pallet storage details
  const calculations = useMemo((): RackCalculation[] => {
    return rackTypes.map((rt) => {
      const palletsPerLevel = Math.floor(rt.bayWidth / pallet.width);
      const palletsPerRack = palletsPerLevel * rt.levels;
      const rackPlacements = placements.filter((p) => p.rackTypeId === rt.id);
      const totalBays = rackPlacements.reduce((sum, p) => sum + p.bays, 0);
      const rackQuantity = rackPlacements.length;
      const totalPallets = totalBays * palletsPerLevel * rt.levels;

      return {
        rackTypeId: rt.id,
        rackName: `Type ${rt.name}`,
        rackQuantity,
        levelsPerRack: rt.levels,
        palletsPerLevel,
        palletsPerRack,
        totalPallets,
        totalBays,
      };
    });
  }, [rackTypes, placements, pallet.width]);

  const grandTotalPallets = useMemo(
    () => calculations.reduce((sum, c) => sum + c.totalPallets, 0),
    [calculations]
  );

  // Auto-layout: generate rack placements from rack types
  const autoLayout = useCallback(() => {
    const newPlacements: RackPlacement[] = [];
    const aisleWidth = 3000;
    const wallClearance = 500;

    let currentY = wallClearance;

    for (const rt of rackTypes) {
      const bayCount = Math.floor((warehouse.length - 2 * wallClearance) / rt.bayWidth);
      if (bayCount <= 0) continue;

      while (currentY + rt.rackDepth * 2 + aisleWidth <= warehouse.width - wallClearance) {
        newPlacements.push({
          id: uuidv4(),
          rackTypeId: rt.id,
          x: wallClearance,
          y: currentY,
          rotation: 0,
          bays: bayCount,
        });

        currentY += rt.rackDepth;

        newPlacements.push({
          id: uuidv4(),
          rackTypeId: rt.id,
          x: wallClearance,
          y: currentY,
          rotation: 0,
          bays: bayCount,
        });

        currentY += rt.rackDepth + aisleWidth;
      }

      if (currentY + rt.rackDepth <= warehouse.width - wallClearance) {
        newPlacements.push({
          id: uuidv4(),
          rackTypeId: rt.id,
          x: wallClearance,
          y: currentY,
          rotation: 0,
          bays: bayCount,
        });
        currentY += rt.rackDepth + aisleWidth;
      }
    }

    setPlacements(newPlacements);
    setSelectedPlacementId(null);
    // Reset history for new layout
    historyRef.current = { entries: [newPlacements.map((p) => ({ ...p }))], index: 0 };
    historyInitialized.current = true;
    setHistoryVersion((v) => v + 1);
  }, [rackTypes, warehouse]);

  // Auto-layout on first mount
  const hasAutoLayouted = useRef(false);
  useEffect(() => {
    if (!hasAutoLayouted.current) {
      hasAutoLayouted.current = true;
      autoLayout();
    }
  }, [autoLayout]);

  return {
    warehouse,
    setWarehouse,
    pallet,
    setPallet,
    rackTypes,
    autoLevels,
    addRackType,
    updateRackType,
    removeRackType,
    placements,
    addPlacement,
    updatePlacement,
    removePlacement,
    duplicatePlacement,
    rotatePlacement,
    selectedPlacementId,
    setSelectedPlacementId,
    gangways,
    addGangway,
    updateGangway,
    removeGangway,
    entryPoints,
    addEntryPoint,
    updateEntryPoint,
    removeEntryPoint,
    calculations,
    grandTotalPallets,
    autoLayout,
    pushHistory,
    undo,
    redo,
    canUndo,
    canRedo,
  };
}
