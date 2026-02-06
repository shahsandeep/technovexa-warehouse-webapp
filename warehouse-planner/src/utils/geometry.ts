import type { Unit } from '../types';

/**
 * Convert a value from a given unit to mm (internal unit)
 */
export function toMM(value: number, unit: Unit): number {
  switch (unit) {
    case 'mm':
      return value;
    case 'm':
      return value * 1000;
    case 'ft':
      return value * 304.8;
  }
}

/**
 * Convert from mm to a display unit
 */
export function fromMM(value: number, unit: Unit): number {
  switch (unit) {
    case 'mm':
      return value;
    case 'm':
      return value / 1000;
    case 'ft':
      return value / 304.8;
  }
}

/**
 * Format a dimension value for display
 */
export function formatDimension(valueMM: number, unit: Unit): string {
  const val = fromMM(valueMM, unit);
  switch (unit) {
    case 'mm':
      return `${Math.round(val)}`;
    case 'm':
      return `${val.toFixed(2)}`;
    case 'ft':
      return `${val.toFixed(1)}`;
  }
}

/**
 * Format with unit label
 */
export function formatWithUnit(valueMM: number, unit: Unit): string {
  return `${formatDimension(valueMM, unit)} ${unit}`;
}

/**
 * Calculate scale factor for SVG rendering
 */
export function calcScale(
  warehouseLength: number,
  warehouseWidth: number,
  viewWidth: number,
  viewHeight: number,
  padding: number = 60
): number {
  const scaleX = (viewWidth - 2 * padding) / warehouseLength;
  const scaleY = (viewHeight - 2 * padding) / warehouseWidth;
  return Math.min(scaleX, scaleY);
}

/**
 * Get drawing scale label (e.g., "1:100")
 */
export function getScaleLabel(scale: number): string {
  const ratio = Math.round(1 / scale);
  return `1:${ratio}`;
}
