const fs = require("fs");
const path = require("path");

const file = path.join(process.cwd(), "app/monitoring/page.tsx");
let s = fs.readFileSync(file, "utf8");
const start = s.indexOf("  async function generateReportImage() {");
const end = s.indexOf("  async function copyWaReport()", start);
if (start < 0 || end < 0) throw new Error("Screenshot generator markers not found");
let fn = s.slice(start, end);

const replaceOnce = (from, to, label) => {
  if (!fn.includes(from)) throw new Error("Missing screenshot design marker: " + label);
  fn = fn.replace(from, to);
};

// Larger, more balanced KPI cards.
replaceOnce(
  'const statY = 165, statW = 250, statH = 72, gap = 14;',
  'const statY = 168, statW = 280, statH = 88, gap = 18;',
  "KPI dimensions"
);
replaceOnce('ctx.beginPath(); ctx.arc(x + 32, y + h / 2, 18, 0, Math.PI * 2); ctx.fill();',
  'ctx.beginPath(); ctx.arc(x + 38, y + h / 2, 22, 0, Math.PI * 2); ctx.fill();',
  "KPI icon size");
replaceOnce('ctx.fillText(icon, x + 32, y + h / 2 + 1);',
  'ctx.fillText(icon, x + 38, y + h / 2 + 1);',
  "KPI icon position");
replaceOnce('ctx.fillText(value, x + 62, y + 30);',
  'ctx.fillText(value, x + 76, y + 38);',
  "KPI value position");
replaceOnce('ctx.fillText(label, x + 62, y + 51);',
  'ctx.fillText(label, x + 76, y + 64);',
  "KPI label position");

// Preserve the same data-driven completion percentage, with a wider progress bar.
replaceOnce('margin + (statW + gap) * 3 + 20, statY + 28',
  'margin + (statW + gap) * 3 + 22, statY + 34',
  "progress title position");
replaceOnce('margin + (statW + gap) * 3 + 20, statY + 54',
  'margin + (statW + gap) * 3 + 22, statY + 67',
  "progress percentage position");
replaceOnce('margin + (statW + gap) * 3 + 86, statY + 47, 360, 8',
  'margin + (statW + gap) * 3 + 112, statY + 58, 340, 10',
  "progress track");
replaceOnce('margin + (statW + gap) * 3 + 86, statY + 47, 360 * pct / 100, 8',
  'margin + (statW + gap) * 3 + 112, statY + 58, 340 * pct / 100, 10',
  "progress fill");

// Deep navy table header with white type and restrained blue dividers.
replaceOnce(
  'const headGrad = ctx.createLinearGradient(0, tableY, 0, tableY + tableHeadH); headGrad.addColorStop(0, "#e9f4fb"); headGrad.addColorStop(1, "#f8fbfd"); ctx.fillStyle = headGrad; ctx.fillRect(tableX, tableY, tableW, tableHeadH); ctx.fillStyle = "#20b486"; ctx.fillRect(tableX, tableY, tableW, 4);',
  'const headGrad = ctx.createLinearGradient(0, tableY, 0, tableY + tableHeadH); headGrad.addColorStop(0, "#124b73"); headGrad.addColorStop(1, "#0d3558"); ctx.fillStyle = headGrad; ctx.fillRect(tableX, tableY, tableW, tableHeadH); ctx.fillStyle = "#20b486"; ctx.fillRect(tableX, tableY, tableW, 4);',
  "navy table header"
);
replaceOnce(
  'ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1;\n      for (let i = 1; i < colX.length - 1; i++) { ctx.beginPath(); ctx.moveTo(colX[i], tableY); ctx.lineTo(colX[i], tableY + totalTableH); ctx.stroke(); }',
  'ctx.strokeStyle = "#376584"; ctx.lineWidth = 1;\n      for (let i = 1; i < colX.length - 1; i++) { ctx.beginPath(); ctx.moveTo(colX[i], tableY); ctx.lineTo(colX[i], tableY + tableHeadH); ctx.stroke(); }',
  "header column dividers"
);
replaceOnce(
  'ctx.fillStyle = "#132d57"; ctx.font = "900 12px Arial"; ctx.textAlign = i >= 4 ? "center" : "left";',
  'ctx.fillStyle = "#ffffff"; ctx.font = "900 12px Arial"; ctx.textAlign = i >= 4 ? "center" : "left";',
  "white table header labels"
);

// Shorter footer; keep legend and BAC signature, remove excess empty space.
replaceOnce('const footerH = 148;', 'const footerH = 130;', "footer height");
replaceOnce('const legendTop = footerY + 30;', 'const legendTop = footerY + 27;', "footer legend position");
replaceOnce('footerY + 76); ctx.lineTo(tableX + tableW - 20, footerY + 76)',
  'footerY + 68); ctx.lineTo(tableX + tableW - 20, footerY + 68)',
  "footer divider");
replaceOnce('tableX + tableW / 2, footerY + 98',
  'tableX + tableW / 2, footerY + 91',
  "footer brand position");
replaceOnce('tableX + tableW / 2, footerY + 114',
  'tableX + tableW / 2, footerY + 107',
  "footer subtitle position");

s = s.slice(0, start) + fn + s.slice(end);
fs.writeFileSync(file, s);
console.log("Applied BAC Report 2.0 screenshot styling: navy table header, larger KPI cards, compact footer.");
