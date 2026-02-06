export type Unit = 'mm' | 'm' | 'ft';

export interface WarehouseConfig {
  length: number;
  width: number;
  clearHeight: number;
  unit: Unit;
  projectName: string;
}

export interface PalletConfig {
  depth: number;
  width: number;
  height: number;
  loadCapacity: number;
}

export interface RackType {
  id: string;
  name: string;
  bayWidth: number;
  rackDepth: number;
  levels: number;
  color: string;
}

export interface RackPlacement {
  id: string;
  rackTypeId: string;
  x: number;
  y: number;
  rotation: number; // 0 or 90
  bays: number;
}

export interface Gangway {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
}

export interface EntryPoint {
  id: string;
  wall: 'top' | 'bottom' | 'left' | 'right';
  position: number; // offset along wall
  width: number;
  label: string;
}

export interface RackCalculation {
  rackTypeId: string;
  rackName: string;
  rackQuantity: number;
  levelsPerRack: number;
  palletsPerLevel: number;
  palletsPerRack: number;
  totalPallets: number;
  totalBays: number;
}

export interface WarehouseState {
  warehouse: WarehouseConfig;
  pallet: PalletConfig;
  rackTypes: RackType[];
  placements: RackPlacement[];
  gangways: Gangway[];
  entryPoints: EntryPoint[];
}

export const RACK_COLORS = [
  '#2563eb', // blue
  '#dc2626', // red
  '#16a34a', // green
  '#9333ea', // purple
  '#ea580c', // orange
  '#0891b2', // cyan
  '#be185d', // pink
  '#854d0e', // amber
];

export const DEFAULT_WAREHOUSE: WarehouseConfig = {
  length: 50000,
  width: 30000,
  clearHeight: 10000,
  unit: 'mm',
  projectName: 'Warehouse Project',
};

export const DEFAULT_PALLET: PalletConfig = {
  depth: 1200,
  width: 1000,
  height: 1500,
  loadCapacity: 1000,
};
