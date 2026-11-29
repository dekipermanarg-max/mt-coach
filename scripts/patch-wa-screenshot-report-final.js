const fs = require("fs");
const path = require("path");

const file = path.join(process.cwd(), "app/monitoring/page.tsx");
let source = fs.readFileSync(file, "utf8");
const start = source.indexOf("  async function generateReportImage() {");
const end = source.indexOf("  async function copyWaReport()", start);
if (start < 0 || end < 0) throw new Error("Final report generator was not found");
let fn = source.slice(start, end);

function replaceRequired(regex, replacement, label) {
  const before = fn;
  fn = fn.replace(regex, replacement);
  if (fn === before) throw new Error("Could not apply final BAC Report 2.0 style: " + label);
}

// Force the visual treatment at the very end of the build pipeline so no legacy
// screenshot patch can overwrite it afterward.
replaceRequired(
  /const statY = \d+, statW = \d+, statH = \d+, gap = \d+;/,
  "const statY = 165, statW = 280, statH = 88, gap = 18;",
  "KPI card dimensions"
);
replaceRequired(
  /ctx\.beginPath\(\); ctx\.arc\(x \+ 32, y \+ h \/ 2, 18, 0, Math\.PI \* 2\); ctx\.fill\(\);/,
  "ctx.beginPath(); ctx.arc(x + 38, y + h / 2, 22, 0, Math.PI * 2); ctx.fill();",
  "KPI icon circles"
);
replaceRequired(/ctx\.fillText\(icon, x \+ 32, y \+ h \/ 2 \+ 1\);/, "ctx.fillText(icon, x + 38, y + h / 2 + 1);", "KPI icon alignment");
replaceRequired(/ctx\.fillText\(value, x \+ 62, y \+ 30\);/, "ctx.fillText(value, x + 76, y + 38);", "KPI value alignment");
replaceRequired(/ctx\.fillText\(label, x \+ 62, y \+ 51\);/, "ctx.fillText(label, x + 76, y + 64);", "KPI label alignment");

// Use a deep BAC navy table header and white column labels.
replaceRequired(
  /const headGrad = ctx\.createLinearGradient\(0, tableY, 0, tableY \+ tableHeadH\); headGrad\.addColorStop\(0, "#[0-9a-fA-F]{6}"\); headGrad\.addColorStop\(1, "#[0-9a-fA-F]{6}"\); ctx\.fillStyle = headGrad; ctx\.fillRect\(tableX, tableY, tableW, tableHeadH\);(?: ctx\.fillStyle = "#20b486"; ctx\.fillRect\(tableX, tableY, tableW, 4\);)?/,
  'const headGrad = ctx.createLinearGradient(0, tableY, 0, tableY + tableHeadH); headGrad.addColorStop(0, "#124b73"); headGrad.addColorStop(1, "#0d3558"); ctx.fillStyle = headGrad; ctx.fillRect(tableX, tableY, tableW, tableHeadH); ctx.fillStyle = "#20b486"; ctx.fillRect(tableX, tableY, tableW, 4);',
  "navy table header background"
);
replaceRequired(
  /ctx\.fillStyle = "#(?:17355f|132d57)"; ctx\.font = "(?:800 13px|900 12px) Arial"; ctx\.textAlign = i >= 4 \? "center" : "left";/,
  'ctx.fillStyle = "#ffffff"; ctx.font = "900 12px Arial"; ctx.textAlign = i >= 4 ? "center" : "left";',
  "white table header text"
);

// Keep vertical separators in the header only; body rows use subtle horizontal rules.
replaceRequired(
  /ctx\.strokeStyle = "#e2e8f0"; ctx\.lineWidth = 1;\s*for \(let i = 1; i < colX\.length - 1; i\+\+\) \{ ctx\.beginPath\(\); ctx\.moveTo\(colX\[i\], tableY\); ctx\.lineTo\(colX\[i\], tableY \+ totalTableH\); ctx\.stroke\(\); \}/,
  'ctx.strokeStyle = "#376584"; ctx.lineWidth = 1; for (let i = 1; i < colX.length - 1; i++) { ctx.beginPath(); ctx.moveTo(colX[i], tableY); ctx.lineTo(colX[i], tableY + tableHeadH); ctx.stroke(); }',
  "table column separators"
);

// Shorten the footer while retaining the three-state legend and BAC signature.
fn = fn.replace(/const footerH = \d+;/, "const footerH = 112;");
fn = fn.replace(/const legendTop = footerY \+ \d+;/, "const legendTop = footerY + 24;");
fn = fn.replace(/footerY \+ 76/g, "footerY + 64");
fn = fn.replace(/footerY \+ 98/g, "footerY + 82");
fn = fn.replace(/footerY \+ 114/g, "footerY + 96");

if (!fn.includes('"#124b73"') || !fn.includes('ctx.fillStyle = "#ffffff"; ctx.font = "900 12px Arial"')) {
  throw new Error("Final BAC Report 2.0 visual verification failed");
}
source = source.slice(0, start) + fn + source.slice(end);
fs.writeFileSync(file, source);
console.log("FINAL BAC REPORT 2.0 PATCH VERIFIED: navy table header, white labels, enlarged KPI cards, compact footer.");
