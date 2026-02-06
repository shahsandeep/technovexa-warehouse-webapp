import jsPDF from 'jspdf';
import 'svg2pdf.js';
import type { WarehouseConfig, PalletConfig, RackType, RackPlacement, RackCalculation } from '../types';
import { calcRackHeight } from '../types';
import { formatWithUnit } from './geometry';

interface PDFExportOptions {
  warehouse: WarehouseConfig;
  pallet: PalletConfig;
  rackTypes: RackType[];
  placements: RackPlacement[];
  calculations: RackCalculation[];
  grandTotal: number;
  floorPlanSvg: SVGElement | null;
  elevationSvgs: Map<string, SVGElement>;
  sideViewSvgs: Map<string, SVGElement>;
}

// ──────────────────────────────────────────────
// Constants
// ──────────────────────────────────────────────
const MARGIN = 12;
const BORDER_OUTER = 0.8;
const BORDER_INNER = 0.3;
const TITLE_BLOCK_H = 24;
const FONT = 'helvetica';

// Colors
const DARK = [30, 41, 59] as const;
const MID = [100, 116, 139] as const;
const LIGHT_BG = [248, 250, 252] as const;
const ACCENT = [37, 99, 235] as const;
const WHITE = [255, 255, 255] as const;

export async function exportToPDF(options: PDFExportOptions): Promise<void> {
  const {
    warehouse, pallet, rackTypes, placements, calculations, grandTotal,
    floorPlanSvg, elevationSvgs, sideViewSvgs,
  } = options;

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3' });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const drawW = pageW - 2 * MARGIN;
  const drawH = pageH - 2 * MARGIN - TITLE_BLOCK_H;
  const totalPages = 1 + rackTypes.length + 1;
  let currentPage = 0;

  // ══════════════════════════════════════════════
  // PAGE 1: FLOOR PLAN
  // ══════════════════════════════════════════════
  currentPage++;
  drawBorder(pdf, pageW, pageH);

  // Drawing title
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(13);
  pdf.setTextColor(...DARK);
  pdf.text('WAREHOUSE GROUND PLAN', MARGIN + 4, MARGIN + 10);

  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(...MID);
  pdf.text(
    `${warehouse.projectName} | ${formatWithUnit(warehouse.length, warehouse.unit)} x ${formatWithUnit(warehouse.width, warehouse.unit)} x ${formatWithUnit(warehouse.height, warehouse.unit)}`,
    MARGIN + 4, MARGIN + 16
  );

  pdf.setDrawColor(...DARK);
  pdf.setLineWidth(0.2);
  pdf.line(MARGIN + 2, MARGIN + 19, pageW - MARGIN - 2, MARGIN + 19);

  // Floor plan SVG
  if (floorPlanSvg) {
    const svgClone = floorPlanSvg.cloneNode(true) as SVGElement;
    const planTop = MARGIN + 22;
    const planH = drawH - 24;
    await pdf.svg(svgClone, {
      x: MARGIN + 2,
      y: planTop,
      width: drawW - 4,
      height: planH,
    });
  }

  drawTitleBlock(pdf, warehouse, pallet, grandTotal, pageW, pageH, currentPage, totalPages, 'GROUND PLAN');
  drawFooter(pdf, currentPage, totalPages, pageW, pageH);

  // ══════════════════════════════════════════════
  // PAGES 2..N: RACK ELEVATIONS (one per rack type)
  // ══════════════════════════════════════════════
  for (const rt of rackTypes) {
    currentPage++;
    pdf.addPage('a3', 'landscape');
    drawBorder(pdf, pageW, pageH);

    const rackPlacements = placements.filter((p) => p.rackTypeId === rt.id);
    const palletsPerLevel = Math.floor(rt.bayWidth / pallet.width);
    const totalPallets = rackPlacements.reduce((sum, p) => sum + p.bays, 0) * palletsPerLevel * rt.levels;
    const rackHeight = calcRackHeight(rt.levels, pallet.height);

    // Page header
    pdf.setFont(FONT, 'bold');
    pdf.setFontSize(13);
    pdf.setTextColor(...DARK);
    pdf.text(`RACK ELEVATION - TYPE ${rt.name}`, MARGIN + 4, MARGIN + 10);

    pdf.setFont(FONT, 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(...MID);
    pdf.text(
      `Bay Width: ${formatWithUnit(rt.bayWidth, warehouse.unit)} | Depth: ${formatWithUnit(rt.rackDepth, warehouse.unit)} | ${rt.levels} Levels | ${palletsPerLevel} Pallets/Level`,
      MARGIN + 4, MARGIN + 16
    );

    pdf.setDrawColor(...DARK);
    pdf.setLineWidth(0.2);
    pdf.line(MARGIN + 2, MARGIN + 19, pageW - MARGIN - 2, MARGIN + 19);

    const drawingTop = MARGIN + 22;
    const specsH = 38;
    const drawingH = drawH - 24 - specsH - 4;

    // Front elevation SVG (left ~58%)
    const elevSvg = elevationSvgs.get(rt.id);
    if (elevSvg) {
      const svgClone = elevSvg.cloneNode(true) as SVGElement;
      await pdf.svg(svgClone, {
        x: MARGIN + 2,
        y: drawingTop,
        width: drawW * 0.58,
        height: drawingH,
      });
    }

    // Side view SVG (right ~38%)
    const sideSvg = sideViewSvgs.get(rt.id);
    if (sideSvg) {
      const svgClone = sideSvg.cloneNode(true) as SVGElement;
      await pdf.svg(svgClone, {
        x: MARGIN + drawW * 0.60,
        y: drawingTop,
        width: drawW * 0.38,
        height: drawingH,
      });
    }

    // Vertical separator between front and side
    pdf.setDrawColor(...MID);
    pdf.setLineWidth(0.15);
    pdf.setLineDashPattern([1.5, 1], 0);
    pdf.line(MARGIN + drawW * 0.59, drawingTop + 2, MARGIN + drawW * 0.59, drawingTop + drawingH - 2);
    pdf.setLineDashPattern([], 0);

    // ── Rack Specifications Box ──
    const specsTop = drawingTop + drawingH + 4;
    const specsW = drawW - 4;
    const specsX = MARGIN + 2;

    pdf.setFillColor(...LIGHT_BG);
    pdf.setDrawColor(...DARK);
    pdf.setLineWidth(0.4);
    pdf.rect(specsX, specsTop, specsW, specsH, 'FD');

    // Specs header bar
    pdf.setFillColor(...DARK);
    pdf.rect(specsX, specsTop, specsW, 7, 'F');
    pdf.setFont(FONT, 'bold');
    pdf.setFontSize(8);
    pdf.setTextColor(...WHITE);
    pdf.text('RACK SPECIFICATIONS', specsX + 4, specsTop + 5);

    pdf.setTextColor(...DARK);

    const col1X = specsX + 4;
    const col2X = specsX + specsW * 0.25;
    const col3X = specsX + specsW * 0.5;
    const col4X = specsX + specsW * 0.75;
    const specRow1 = specsTop + 13;
    const specRow2 = specsTop + 19;
    const specRow3 = specsTop + 25;
    const specRow4 = specsTop + 31;

    drawSpecItem(pdf, col1X, specRow1, 'Rack Type:', `Type ${rt.name}`);
    drawSpecItem(pdf, col1X, specRow2, 'Bay Width:', formatWithUnit(rt.bayWidth, warehouse.unit));
    drawSpecItem(pdf, col1X, specRow3, 'Rack Depth:', formatWithUnit(rt.rackDepth, warehouse.unit));
    drawSpecItem(pdf, col1X, specRow4, 'Upright Height:', formatWithUnit(rackHeight, warehouse.unit));

    drawSpecItem(pdf, col2X, specRow1, 'Levels:', String(rt.levels));
    drawSpecItem(pdf, col2X, specRow2, 'Pallets/Level:', String(palletsPerLevel));
    drawSpecItem(pdf, col2X, specRow3, 'Pallets/Bay:', String(palletsPerLevel * rt.levels));
    drawSpecItem(pdf, col2X, specRow4, 'Pallet Load:', `${pallet.loadCapacity} KGS UDL`);

    drawSpecItem(pdf, col3X, specRow1, 'Pallet Width:', formatWithUnit(pallet.width, warehouse.unit));
    drawSpecItem(pdf, col3X, specRow2, 'Pallet Depth:', formatWithUnit(pallet.depth, warehouse.unit));
    drawSpecItem(pdf, col3X, specRow3, 'Pallet Height:', formatWithUnit(pallet.height, warehouse.unit));
    drawSpecItem(pdf, col3X, specRow4, 'Warehouse Ht:', formatWithUnit(warehouse.height, warehouse.unit));

    // Summary box
    pdf.setFillColor(...ACCENT);
    pdf.roundedRect(col4X, specRow1 - 4, specsW * 0.22, 24, 2, 2, 'F');
    pdf.setFont(FONT, 'bold');
    pdf.setFontSize(7);
    pdf.setTextColor(...WHITE);
    pdf.text('PLACEMENT SUMMARY', col4X + 4, specRow1 + 1);
    pdf.setFontSize(7.5);
    pdf.text(`Rows: ${rackPlacements.length}`, col4X + 4, specRow2 + 1);
    pdf.text(`Bays: ${rackPlacements.reduce((s, p) => s + p.bays, 0)}`, col4X + 4, specRow3 + 1);
    pdf.setFontSize(10);
    pdf.text(`${totalPallets} Pallets`, col4X + 4, specRow4 + 2);

    drawTitleBlock(pdf, warehouse, pallet, grandTotal, pageW, pageH, currentPage, totalPages, `ELEVATION - TYPE ${rt.name}`);
    drawFooter(pdf, currentPage, totalPages, pageW, pageH);
  }

  // ══════════════════════════════════════════════
  // LAST PAGE: STORAGE DETAILS
  // ══════════════════════════════════════════════
  currentPage++;
  pdf.addPage('a3', 'landscape');
  drawBorder(pdf, pageW, pageH);

  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(13);
  pdf.setTextColor(...DARK);
  pdf.text('PALLET STORAGE DETAILS', MARGIN + 4, MARGIN + 10);

  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(8);
  pdf.setTextColor(...MID);
  pdf.text(
    `${warehouse.projectName} | Total Pallet Positions: ${grandTotal}`,
    MARGIN + 4, MARGIN + 16
  );

  pdf.setDrawColor(...DARK);
  pdf.setLineWidth(0.2);
  pdf.line(MARGIN + 2, MARGIN + 19, pageW - MARGIN - 2, MARGIN + 19);

  const tableTop = MARGIN + 26;
  drawStorageTable(pdf, calculations, grandTotal, MARGIN + 4, tableTop, drawW - 8);

  const summaryTop = tableTop + (calculations.length + 3) * 9 + 12;
  drawProjectSummary(pdf, warehouse, pallet, rackTypes, placements, grandTotal, MARGIN + 4, summaryTop, drawW - 8);

  drawTitleBlock(pdf, warehouse, pallet, grandTotal, pageW, pageH, currentPage, totalPages, 'STORAGE DETAILS');
  drawFooter(pdf, currentPage, totalPages, pageW, pageH);

  pdf.save(`${warehouse.projectName.replace(/\s+/g, '_')}_Warehouse_Plan.pdf`);
}

// ──────────────────────────────────────────────
// Drawing border
// ──────────────────────────────────────────────
function drawBorder(pdf: jsPDF, pageW: number, pageH: number) {
  pdf.setDrawColor(...DARK);
  pdf.setLineWidth(BORDER_OUTER);
  pdf.rect(MARGIN, MARGIN, pageW - 2 * MARGIN, pageH - 2 * MARGIN);

  pdf.setLineWidth(BORDER_INNER);
  pdf.rect(MARGIN + 2, MARGIN + 2, pageW - 2 * MARGIN - 4, pageH - 2 * MARGIN - 4);
}

// ──────────────────────────────────────────────
// Title block at bottom
// ──────────────────────────────────────────────
function drawTitleBlock(
  pdf: jsPDF,
  warehouse: WarehouseConfig,
  pallet: PalletConfig,
  grandTotal: number,
  pageW: number,
  pageH: number,
  pageNum: number,
  totalPages: number,
  drawingTitle: string,
) {
  const tbY = pageH - MARGIN - TITLE_BLOCK_H;
  const tbW = pageW - 2 * MARGIN;
  const tbX = MARGIN;

  // Separator
  pdf.setDrawColor(...DARK);
  pdf.setLineWidth(0.5);
  pdf.line(tbX + 2, tbY, tbX + tbW - 2, tbY);

  // Background
  pdf.setFillColor(...LIGHT_BG);
  pdf.rect(tbX + 2, tbY, tbW - 4, TITLE_BLOCK_H - 2, 'F');

  // Column dividers
  const col1W = tbW * 0.20;
  const col2W = tbW * 0.30;
  const col3W = tbW * 0.25;

  pdf.setLineWidth(0.2);
  pdf.setDrawColor(...MID);
  pdf.line(tbX + col1W, tbY + 1, tbX + col1W, tbY + TITLE_BLOCK_H - 3);
  pdf.line(tbX + col1W + col2W, tbY + 1, tbX + col1W + col2W, tbY + TITLE_BLOCK_H - 3);
  pdf.line(tbX + col1W + col2W + col3W, tbY + 1, tbX + col1W + col2W + col3W, tbY + TITLE_BLOCK_H - 3);

  // Col 1: Company/Tool
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(...DARK);
  pdf.text('TECHNOVEXA WAREHOUSE PLANNER', tbX + 6, tbY + 7);
  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(6.5);
  pdf.setTextColor(...MID);
  pdf.text('Engineering-Grade Layout', tbX + 6, tbY + 12);
  pdf.text(`Generated: ${new Date().toLocaleDateString('en-GB')}`, tbX + 6, tbY + 17);

  // Col 2: Drawing info
  const c2X = tbX + col1W + 5;
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(...DARK);
  pdf.text(drawingTitle, c2X, tbY + 7);
  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(...MID);
  pdf.text(`Project: ${warehouse.projectName}`, c2X, tbY + 13);
  pdf.text(`Warehouse: ${formatWithUnit(warehouse.length, warehouse.unit)} (L) x ${formatWithUnit(warehouse.width, warehouse.unit)} (W) x ${formatWithUnit(warehouse.height, warehouse.unit)} (H)`, c2X, tbY + 18);

  // Col 3: Pallet info
  const c3X = tbX + col1W + col2W + 5;
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(7);
  pdf.setTextColor(...DARK);
  pdf.text('PALLET SPECIFICATION', c3X, tbY + 7);
  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(6.5);
  pdf.setTextColor(...MID);
  pdf.text(`${formatWithUnit(pallet.width, warehouse.unit)} (W) x ${formatWithUnit(pallet.depth, warehouse.unit)} (D) x ${formatWithUnit(pallet.height, warehouse.unit)} (H)`, c3X, tbY + 13);
  pdf.text(`Load Capacity: ${pallet.loadCapacity} KGS UDL`, c3X, tbY + 18);
  pdf.text('ALL DIMENSIONS IN ' + warehouse.unit.toUpperCase(), c3X, tbY + 22);

  // Col 4: Sheet & Summary
  const c4X = tbX + col1W + col2W + col3W + 5;

  pdf.setFillColor(...DARK);
  pdf.roundedRect(c4X, tbY + 2, 32, 10, 1, 1, 'F');
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(...WHITE);
  pdf.text(`SHEET ${pageNum} / ${totalPages}`, c4X + 3, tbY + 9);

  pdf.setFillColor(...ACCENT);
  pdf.roundedRect(c4X, tbY + 14, 42, 8, 1, 1, 'F');
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(9);
  pdf.setTextColor(...WHITE);
  pdf.text(`TOTAL: ${grandTotal} PALLETS`, c4X + 3, tbY + 20);
}

// ──────────────────────────────────────────────
// Footer
// ──────────────────────────────────────────────
function drawFooter(
  pdf: jsPDF,
  pageNum: number,
  totalPages: number,
  pageW: number,
  pageH: number,
) {
  const footerY = pageH - MARGIN + 4;
  pdf.setFontSize(5.5);
  pdf.setFont(FONT, 'normal');
  pdf.setTextColor(...MID);
  pdf.text(`Sheet ${pageNum} of ${totalPages}`, MARGIN + 2, footerY);
  pdf.text('Generated by Technovexa Warehouse Planner', pageW / 2 - 25, footerY);
  pdf.text(new Date().toLocaleDateString('en-GB'), pageW - MARGIN - 20, footerY);
}

// ──────────────────────────────────────────────
// Spec item helper
// ──────────────────────────────────────────────
function drawSpecItem(pdf: jsPDF, x: number, y: number, label: string, value: string) {
  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(...MID);
  pdf.text(label, x, y);
  pdf.setFont(FONT, 'bold');
  pdf.setTextColor(...DARK);
  pdf.text(value, x + pdf.getTextWidth(label) + 2, y);
}

// ──────────────────────────────────────────────
// Storage details table
// ──────────────────────────────────────────────
function drawStorageTable(
  pdf: jsPDF,
  calculations: RackCalculation[],
  grandTotal: number,
  x: number,
  y: number,
  width: number,
) {
  const colWidths = [
    width * 0.05, width * 0.15, width * 0.10, width * 0.12,
    width * 0.12, width * 0.14, width * 0.14, width * 0.18,
  ];
  const rowH = 9;
  const headers = [
    'SL NO', 'RACK NAME', 'RACK QTY', 'TOTAL BAYS',
    'LEVELS/RACK', 'PALLETS/LEVEL', 'PALLETS/RACK', 'TOTAL PALLETS',
  ];

  // Header row
  pdf.setFillColor(...DARK);
  let cx = x;
  for (let i = 0; i < headers.length; i++) {
    pdf.rect(cx, y, colWidths[i], rowH, 'F');
    cx += colWidths[i];
  }

  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(...WHITE);
  cx = x;
  for (let i = 0; i < headers.length; i++) {
    const textW = pdf.getTextWidth(headers[i]);
    pdf.text(headers[i], cx + (colWidths[i] - textW) / 2, y + 6);
    cx += colWidths[i];
  }

  // Data rows
  pdf.setTextColor(...DARK);
  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(8);

  calculations.forEach((calc, idx) => {
    const ry = y + (idx + 1) * rowH;
    cx = x;

    if (idx % 2 === 0) {
      pdf.setFillColor(...LIGHT_BG);
      pdf.rect(cx, ry, colWidths.reduce((a, b) => a + b, 0), rowH, 'F');
    }

    const row = [
      String(idx + 1), calc.rackName, String(calc.rackQuantity),
      String(calc.totalBays), String(calc.levelsPerRack), String(calc.palletsPerLevel),
      String(calc.palletsPerRack), String(calc.totalPallets),
    ];

    for (let i = 0; i < row.length; i++) {
      pdf.setDrawColor(200, 210, 220);
      pdf.setLineWidth(0.15);
      pdf.rect(cx, ry, colWidths[i], rowH);

      if (i === 7 || i === 1) {
        pdf.setFont(FONT, 'bold');
      } else {
        pdf.setFont(FONT, 'normal');
      }

      pdf.setTextColor(...DARK);
      const textW = pdf.getTextWidth(row[i]);
      if (i <= 1) {
        pdf.text(row[i], cx + 3, ry + 6);
      } else {
        pdf.text(row[i], cx + (colWidths[i] - textW) / 2, ry + 6);
      }
      cx += colWidths[i];
    }
  });

  // Grand total row
  const totalY = y + (calculations.length + 1) * rowH;
  cx = x;
  const totalWidth = colWidths.slice(0, 7).reduce((a, b) => a + b, 0);

  pdf.setFillColor(...DARK);
  pdf.rect(cx, totalY, totalWidth, rowH + 1, 'F');
  pdf.rect(cx + totalWidth, totalY, colWidths[7], rowH + 1, 'F');

  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(...WHITE);
  const gtLabel = 'GRAND TOTAL PALLET POSITIONS';
  pdf.text(gtLabel, cx + totalWidth / 2 - pdf.getTextWidth(gtLabel) / 2, totalY + 6.5);

  pdf.setFontSize(11);
  const gtStr = String(grandTotal);
  const gtW = pdf.getTextWidth(gtStr);
  pdf.text(gtStr, cx + totalWidth + (colWidths[7] - gtW) / 2, totalY + 7);
}

// ──────────────────────────────────────────────
// Project summary section
// ──────────────────────────────────────────────
function drawProjectSummary(
  pdf: jsPDF,
  warehouse: WarehouseConfig,
  pallet: PalletConfig,
  rackTypes: RackType[],
  placements: RackPlacement[],
  grandTotal: number,
  x: number,
  y: number,
  width: number,
) {
  const boxH = 50;
  const col3 = width / 3;

  pdf.setFillColor(...LIGHT_BG);
  pdf.setDrawColor(...DARK);
  pdf.setLineWidth(0.3);
  pdf.rect(x, y, width, boxH, 'FD');

  // Header bar
  pdf.setFillColor(...ACCENT);
  pdf.rect(x, y, width, 7, 'F');
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(8);
  pdf.setTextColor(...WHITE);
  pdf.text('PROJECT SUMMARY', x + 4, y + 5);

  // Column dividers
  pdf.setDrawColor(200, 210, 220);
  pdf.setLineWidth(0.15);
  pdf.line(x + col3, y + 8, x + col3, y + boxH - 2);
  pdf.line(x + col3 * 2, y + 8, x + col3 * 2, y + boxH - 2);

  // Column 1: Warehouse Info
  const c1X = x + 4;
  let rowY = y + 14;
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(...DARK);
  pdf.text('WAREHOUSE', c1X, rowY);

  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(...MID);
  rowY += 5;
  pdf.text(`Project: ${warehouse.projectName}`, c1X, rowY);
  rowY += 4.5;
  pdf.text(`Length: ${formatWithUnit(warehouse.length, warehouse.unit)}`, c1X, rowY);
  rowY += 4.5;
  pdf.text(`Width: ${formatWithUnit(warehouse.width, warehouse.unit)}`, c1X, rowY);
  rowY += 4.5;
  pdf.text(`Height: ${formatWithUnit(warehouse.height, warehouse.unit)}`, c1X, rowY);
  rowY += 4.5;
  pdf.text(`Units: ${warehouse.unit.toUpperCase()}`, c1X, rowY);

  // Column 2: Rack Info
  const c2X = x + col3 + 4;
  rowY = y + 14;
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(...DARK);
  pdf.text('RACK TYPES', c2X, rowY);

  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(...MID);

  for (const rt of rackTypes) {
    const rtPlacements = placements.filter((p) => p.rackTypeId === rt.id);
    const totalBays = rtPlacements.reduce((s, p) => s + p.bays, 0);
    rowY += 5;
    pdf.text(`Type ${rt.name}: ${formatWithUnit(rt.bayWidth, warehouse.unit)} bay, ${rt.rackDepth} depth, ${rt.levels}L | ${rtPlacements.length} rows, ${totalBays} bays`, c2X, rowY);
  }

  rowY += 5;
  pdf.text(`Pallet: ${formatWithUnit(pallet.width, warehouse.unit)} x ${formatWithUnit(pallet.depth, warehouse.unit)} x ${formatWithUnit(pallet.height, warehouse.unit)}`, c2X, rowY);
  rowY += 4.5;
  pdf.text(`Load Capacity: ${pallet.loadCapacity} KGS UDL per level`, c2X, rowY);

  // Column 3: Grand totals
  const c3X = x + col3 * 2 + 4;
  rowY = y + 14;
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(7.5);
  pdf.setTextColor(...DARK);
  pdf.text('TOTALS', c3X, rowY);

  pdf.setFont(FONT, 'normal');
  pdf.setFontSize(7);
  pdf.setTextColor(...MID);
  rowY += 5;
  pdf.text(`Total Rack Rows: ${placements.length}`, c3X, rowY);
  rowY += 4.5;
  pdf.text(`Total Bays: ${placements.reduce((s, p) => s + p.bays, 0)}`, c3X, rowY);
  rowY += 4.5;
  pdf.text(`Rack Types: ${rackTypes.length}`, c3X, rowY);

  // Grand total highlight
  rowY += 7;
  pdf.setFillColor(...ACCENT);
  pdf.roundedRect(c3X - 2, rowY - 4, col3 - 8, 11, 2, 2, 'F');
  pdf.setFont(FONT, 'bold');
  pdf.setFontSize(10);
  pdf.setTextColor(...WHITE);
  pdf.text(`TOTAL: ${grandTotal} PALLET POSITIONS`, c3X + 2, rowY + 3);
}
