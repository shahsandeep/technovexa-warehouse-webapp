import jsPDF from 'jspdf';
import 'svg2pdf.js';
import type { WarehouseConfig, PalletConfig, RackCalculation } from '../types';
import { formatWithUnit } from './geometry';

interface PDFExportOptions {
  warehouse: WarehouseConfig;
  pallet: PalletConfig;
  calculations: RackCalculation[];
  grandTotal: number;
  floorPlanSvg: SVGElement | null;
  elevationSvgs: Map<string, SVGElement>;
  sideViewSvg: SVGElement | null;
}

export async function exportToPDF(options: PDFExportOptions): Promise<void> {
  const {
    warehouse,
    pallet,
    calculations,
    grandTotal,
    floorPlanSvg,
    elevationSvgs,
    sideViewSvg,
  } = options;

  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a3',
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageW - 2 * margin;
  const contentH = pageH - 2 * margin;

  // ========== PAGE 1: Title + Floor Plan ==========
  drawTitleBlock(pdf, warehouse, pallet, grandTotal, margin, pageW);

  // Floor plan
  if (floorPlanSvg) {
    const svgClone = floorPlanSvg.cloneNode(true) as SVGElement;
    // Place floor plan below title block
    const planY = margin + 45;
    const planH = contentH - 50;
    await pdf.svg(svgClone, {
      x: margin,
      y: planY,
      width: contentW,
      height: planH,
    });
  }

  drawFooter(pdf, 1, pageW, pageH);

  // ========== PAGE 2: Elevation Drawings ==========
  if (elevationSvgs.size > 0) {
    pdf.addPage('a3', 'landscape');

    pdf.setFontSize(14);
    pdf.setFont('helvetica', 'bold');
    pdf.text('RACK ELEVATION DRAWINGS', margin, margin + 8);

    pdf.setDrawColor(0);
    pdf.setLineWidth(0.3);
    pdf.line(margin, margin + 12, pageW - margin, margin + 12);

    let yOffset = margin + 18;
    const elevH = (contentH - 30) / Math.max(elevationSvgs.size, 1);

    for (const [, svg] of elevationSvgs) {
      const svgClone = svg.cloneNode(true) as SVGElement;
      await pdf.svg(svgClone, {
        x: margin,
        y: yOffset,
        width: contentW * 0.65,
        height: Math.min(elevH - 5, 100),
      });
      yOffset += elevH;
    }

    // Side view
    if (sideViewSvg) {
      const svgClone = sideViewSvg.cloneNode(true) as SVGElement;
      await pdf.svg(svgClone, {
        x: margin + contentW * 0.67,
        y: margin + 18,
        width: contentW * 0.32,
        height: Math.min(contentH - 30, 100),
      });
    }

    drawFooter(pdf, 2, pageW, pageH);
  }

  // ========== PAGE 3: Storage Details Table ==========
  pdf.addPage('a3', 'landscape');

  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('PALLET STORAGE DETAILS', margin, margin + 8);

  pdf.setDrawColor(0);
  pdf.setLineWidth(0.3);
  pdf.line(margin, margin + 12, pageW - margin, margin + 12);

  drawStorageTable(pdf, calculations, grandTotal, margin, margin + 20, contentW);

  // Project info below table
  const infoY = margin + 20 + (calculations.length + 3) * 8 + 15;
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`Project: ${warehouse.projectName}`, margin, infoY);
  pdf.text(
    `Warehouse: ${formatWithUnit(warehouse.length, warehouse.unit)} x ${formatWithUnit(warehouse.width, warehouse.unit)}`,
    margin,
    infoY + 5
  );
  pdf.text(
    `Pallet: ${formatWithUnit(pallet.width, warehouse.unit)} x ${formatWithUnit(pallet.depth, warehouse.unit)} x ${formatWithUnit(pallet.height, warehouse.unit)}, ${pallet.loadCapacity} kg`,
    margin,
    infoY + 10
  );

  drawFooter(pdf, elevationSvgs.size > 0 ? 3 : 2, pageW, pageH);

  pdf.save(`${warehouse.projectName.replace(/\s+/g, '_')}_Warehouse_Plan.pdf`);
}

function drawTitleBlock(
  pdf: jsPDF,
  warehouse: WarehouseConfig,
  pallet: PalletConfig,
  grandTotal: number,
  margin: number,
  pageW: number,
) {
  const titleH = 40;
  const x = margin;
  const y = margin;
  const w = pageW - 2 * margin;

  // Title block border
  pdf.setDrawColor(0);
  pdf.setLineWidth(0.8);
  pdf.rect(x, y, w, titleH);

  // Vertical dividers
  pdf.setLineWidth(0.3);
  pdf.line(x + w * 0.4, y, x + w * 0.4, y + titleH);
  pdf.line(x + w * 0.7, y, x + w * 0.7, y + titleH);

  // Title
  pdf.setFontSize(16);
  pdf.setFont('helvetica', 'bold');
  pdf.text('PALLET STORAGE DETAILS', x + 5, y + 10);

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`Project: ${warehouse.projectName}`, x + 5, y + 18);
  pdf.text(
    `Warehouse: ${formatWithUnit(warehouse.length, warehouse.unit)} x ${formatWithUnit(warehouse.width, warehouse.unit)}`,
    x + 5,
    y + 25
  );
  pdf.text(`Clear Height: ${formatWithUnit(warehouse.clearHeight, warehouse.unit)}`, x + 5, y + 32);

  // Pallet info
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  pdf.text('PALLET SPECIFICATION', x + w * 0.4 + 5, y + 10);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`Width: ${formatWithUnit(pallet.width, warehouse.unit)}`, x + w * 0.4 + 5, y + 18);
  pdf.text(`Depth: ${formatWithUnit(pallet.depth, warehouse.unit)}`, x + w * 0.4 + 5, y + 25);
  pdf.text(`Height: ${formatWithUnit(pallet.height, warehouse.unit)}`, x + w * 0.4 + 5, y + 32);
  pdf.text(`Load: ${pallet.loadCapacity} kg`, x + w * 0.4 + 5, y + 38);

  // Summary
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');
  pdf.text('SUMMARY', x + w * 0.7 + 5, y + 10);
  pdf.setFontSize(14);
  pdf.text(`Total Pallets: ${grandTotal}`, x + w * 0.7 + 5, y + 22);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`Date: ${new Date().toLocaleDateString()}`, x + w * 0.7 + 5, y + 32);
  pdf.text('ALL DIMENSIONS ARE IN MM', x + w * 0.7 + 5, y + 38);
}

function drawStorageTable(
  pdf: jsPDF,
  calculations: RackCalculation[],
  grandTotal: number,
  x: number,
  y: number,
  width: number
) {
  const colWidths = [
    width * 0.06, // SL
    width * 0.16, // Rack Name
    width * 0.12, // Qty
    width * 0.12, // Total Bays
    width * 0.12, // Levels
    width * 0.14, // Pallets/Level
    width * 0.14, // Pallets/Rack
    width * 0.14, // Total
  ];
  const rowH = 8;

  const headers = [
    'SL No',
    'Rack Name',
    'Rack Qty',
    'Total Bays',
    'Levels/Rack',
    'Pallets/Level',
    'Pallets/Rack',
    'Total Pallets',
  ];

  // Header row
  pdf.setFillColor(30, 41, 59);
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(9);
  pdf.setFont('helvetica', 'bold');

  let cx = x;
  for (let i = 0; i < headers.length; i++) {
    pdf.rect(cx, y, colWidths[i], rowH, 'F');
    pdf.text(headers[i], cx + 2, y + 5.5);
    cx += colWidths[i];
  }

  // Data rows
  pdf.setTextColor(0, 0, 0);
  pdf.setFont('helvetica', 'normal');
  calculations.forEach((calc, idx) => {
    const ry = y + (idx + 1) * rowH;
    cx = x;

    if (idx % 2 === 1) {
      pdf.setFillColor(241, 245, 249);
      pdf.rect(cx, ry, colWidths.reduce((a, b) => a + b, 0), rowH, 'F');
    }

    const row = [
      String(idx + 1),
      calc.rackName,
      String(calc.rackQuantity),
      String(calc.totalBays),
      String(calc.levelsPerRack),
      String(calc.palletsPerLevel),
      String(calc.palletsPerRack),
      String(calc.totalPallets),
    ];

    for (let i = 0; i < row.length; i++) {
      pdf.rect(cx, ry, colWidths[i], rowH);
      pdf.text(row[i], cx + 2, ry + 5.5);
      cx += colWidths[i];
    }
  });

  // Grand total row
  const totalY = y + (calculations.length + 1) * rowH;
  cx = x;
  pdf.setFillColor(30, 41, 59);
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  const totalWidth = colWidths.slice(0, 7).reduce((a, b) => a + b, 0);
  pdf.rect(cx, totalY, totalWidth, rowH, 'F');
  pdf.text('GRAND TOTAL', cx + 2, totalY + 5.5);
  cx = x + totalWidth;
  pdf.rect(cx, totalY, colWidths[7], rowH, 'F');
  pdf.text(String(grandTotal), cx + 2, totalY + 5.5);
}

function drawFooter(
  pdf: jsPDF,
  pageNum: number,
  pageW: number,
  pageH: number
) {
  const footerY = pageH - 8;
  pdf.setDrawColor(0);
  pdf.setLineWidth(0.3);
  pdf.line(15, footerY - 3, pageW - 15, footerY - 3);

  pdf.setFontSize(7);
  pdf.setFont('helvetica', 'normal');
  pdf.setTextColor(100, 100, 100);
  pdf.text(`Page ${pageNum}`, 15, footerY);
  pdf.text('Generated by AI Warehouse Ground Planner', pageW / 2 - 30, footerY);
  pdf.text(`v1.0`, pageW - 25, footerY);
  pdf.setTextColor(0, 0, 0);
}
