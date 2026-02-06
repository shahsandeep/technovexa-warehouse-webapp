import { useCallback, useMemo, useState } from 'react';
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
} from '../types';

export function useWarehouseStore() {
  const [warehouse, setWarehouse] = useState<WarehouseConfig>(DEFAULT_WAREHOUSE);
  const [pallet, setPallet] = useState<PalletConfig>(DEFAULT_PALLET);
  const [rackTypes, setRackTypes] = useState<RackType[]>([
    {
      id: uuidv4(),
      name: 'A',
      bayWidth: 2700,
      rackDepth: 1000,
      levels: 4,
      color: RACK_COLORS[0],
    },
  ]);
  const [placements, setPlacements] = useState<RackPlacement[]>([]);
  const [gangways, setGangways] = useState<Gangway[]>([]);
  const [entryPoints, setEntryPoints] = useState<EntryPoint[]>([]);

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
        levels: 4,
        color: RACK_COLORS[colorIndex],
      },
    ]);
  }, [rackTypes.length]);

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
    const aisleWidth = 3000; // 3m aisles
    const wallClearance = 500;

    let currentY = wallClearance;

    // Sort rack types to fill the warehouse
    for (const rt of rackTypes) {
      const bayCount = Math.floor((warehouse.length - 2 * wallClearance) / rt.bayWidth);
      if (bayCount <= 0) continue;

      // Place pairs of racks (back-to-back) with aisles
      while (currentY + rt.rackDepth * 2 + aisleWidth <= warehouse.width - wallClearance) {
        // First rack row
        newPlacements.push({
          id: uuidv4(),
          rackTypeId: rt.id,
          x: wallClearance,
          y: currentY,
          rotation: 0,
          bays: bayCount,
        });

        currentY += rt.rackDepth;

        // Second rack row (back-to-back)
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

      // If space for one more single row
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
  }, [rackTypes, warehouse]);

  return {
    warehouse,
    setWarehouse,
    pallet,
    setPallet,
    rackTypes,
    addRackType,
    updateRackType,
    removeRackType,
    placements,
    addPlacement,
    updatePlacement,
    removePlacement,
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
  };
}
