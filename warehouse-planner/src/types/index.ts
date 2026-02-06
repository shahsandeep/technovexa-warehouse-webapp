export type Unit = 'mm' | 'm' | 'ft';

export interface WarehouseConfig {
  length: number;
  width: number;
  height: number;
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

// Rack engineering constants (all in mm)
export const BEAM_HEIGHT = 120; // beam/cross-bar thickness
export const BASE_PLATE_HEIGHT = 50; // base plate height
export const UPRIGHT_WIDTH = 90; // upright frame section width
export const CLEARANCE_ABOVE_PALLET = 150; // min gap between pallet top and next beam

/**
 * Calculate how many storage levels fit in the given warehouse height.
 * Level height = pallet height + beam + clearance
 * Available height = warehouse height - base plate - top clearance (500mm from ceiling)
 */
export function calcAutoLevels(warehouseHeight: number, palletHeight: number): number {
  const levelHeight = palletHeight + BEAM_HEIGHT + CLEARANCE_ABOVE_PALLET;
  const topClearance = 500; // min 500mm from top of rack to ceiling
  const available = warehouseHeight - BASE_PLATE_HEIGHT - topClearance;
  const levels = Math.floor(available / levelHeight);
  return Math.max(1, levels);
}

/**
 * Calculate total rack height for a given number of levels and pallet height
 */
export function calcRackHeight(levels: number, palletHeight: number): number {
  const levelHeight = palletHeight + BEAM_HEIGHT + CLEARANCE_ABOVE_PALLET;
  return BASE_PLATE_HEIGHT + levels * levelHeight + BEAM_HEIGHT;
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
  height: 10000,
  unit: 'mm',
  projectName: 'Warehouse Project',
};

export const DEFAULT_PALLET: PalletConfig = {
  depth: 1200,
  width: 1000,
  height: 1500,
  loadCapacity: 1000,
};
