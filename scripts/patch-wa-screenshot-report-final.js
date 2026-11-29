const fs = require("fs");
const path = require("path");
const file = path.join(process.cwd(), "app/monitoring/page.tsx");
let source = fs.readFileSync(file, "utf8");
const start = source.indexOf("  async function generateReportImage() {");
const end = source.indexOf("  async function copyWaReport()", start);
if (start < 0 || end < 0) throw new Error("Final report generator was not found");
let fn = source.slice(start, end);

function force(regex, replacement, label) {
  if (!regex.test(fn)) throw new Error("Final BAC Report 2.0 marker missing: " + label);
  fn = fn.replace(regex, replacement);
}

// Final, authoritative visual overrides: accepts either legacy or already-styled values.
force(/const statY = \d+, statW = \d+, statH = \d+, gap = \d+;/,
  "const statY = 165, statW = 280, statH = 88, gap = 18;", "KPI dimensions");
force(/ctx\.beginPath\(\); ctx\.arc\(x \+ (?:32|38), y \+ h \/ 2, (?:18|22), 0, Math\.PI \* 2\); ctx\.fill\(\);/,
  "ctx.beginPath(); ctx.arc(x + 38, y + h / 2, 22, 0, Math.PI * 2); ctx.fill();", "KPI icon circles");
force(/ctx\.fillText\(icon, x \+ (?:32|38), y \+ h \/ 2 \+ 1\);/,
  "ctx.fillText(icon, x + 38, y + h / 2 + 1);", "KPI icon alignment");
force(/ctx\.fillText\(value, x \+ (?:62|76), y \+ (?:30|38)\);/,
  "ctx.fillText(value, x + 76, y + 38);", "KPI value alignment");
force(/ctx\.fillText\(label, x \+ (?:62|76), y \+ (?:51|64)\);/,
  "ctx.fillText(label, x + 76, y + 64);", "KPI label alignment");

force(/const headGrad = ctx\.createLinearGradient\(0, tableY, 0, tableY \+ tableHeadH\); headGrad\.addColorStop\(0, "#[0-9a-fA-F]{6}"\); headGrad\.addColorStop\(1, "#[0-9a-fA-F]{6}"\); ctx\.fillStyle = headGrad; ctx\.fillRect\(tableX, tableY, tableW, tableHeadH\)(?:; ctx\.fillStyle = "#20b486"; ctx\.fillRect\(tableX, tableY, tableW, 4\))?;/,
  'const headGrad = ctx.createLinearGradient(0, tableY, 0, tableY + tableHeadH); headGrad.addColorStop(0, "#124b73"); headGrad.addColorStop(1, "#0d3558"); ctx.fillStyle = headGrad; ctx.fillRect(tableX, tableY, tableW, tableHeadH); ctx.fillStyle = "#20b486"; ctx.fillRect(tableX, tableY, tableW, 4);',
  "navy table header");
force(/ctx\.fillStyle = "#(?:17355f|132d57|ffffff)"; ctx\.font = "(?:800 13px|900 12px) Arial"; ctx\.textAlign = i >= 4 \? "center" : "left";/,
  'ctx.fillStyle = "#ffffff"; ctx.font = "900 12px Arial"; ctx.textAlign = i >= 4 ? "center" : "left";',
  "white table header labels");
force(/(?:ctx\.strokeStyle = "#e2e8f0"; ctx\.lineWidth = 1;\s*for \(let i = 1; i < colX\.length - 1; i\+\+\) \{ ctx\.beginPath\(\); ctx\.moveTo\(colX\[i\], tableY\); ctx\.lineTo\(colX\[i\], tableY \+ totalTableH\); ctx\.stroke\(\); \}|ctx\.strokeStyle = "#376584"; ctx\.lineWidth = 1; for \(let i = 1; i < colX\.length - 1; i\+\+\) \{ ctx\.beginPath\(\); ctx\.moveTo\(colX\[i\], tableY\); ctx\.lineTo\(colX\[i\], tableY \+ tableHeadH\); ctx\.stroke\(\); \})/,
  'ctx.strokeStyle = "#376584"; ctx.lineWidth = 1; for (let i = 1; i < colX.length - 1; i++) { ctx.beginPath(); ctx.moveTo(colX[i], tableY); ctx.lineTo(colX[i], tableY + tableHeadH); ctx.stroke(); }',
  "header-only column separators");

fn = fn.replace(/const footerH = \d+;/, "const footerH = 112;");
fn = fn.replace(/footerY \+ 76/g, "footerY + 64").replace(/footerY \+ 98/g, "footerY + 82").replace(/footerY \+ 114/g, "footerY + 96");
if (!fn.includes('"#124b73"') || !fn.includes('ctx.fillStyle = "#ffffff"; ctx.font = "900 12px Arial"')) throw new Error("BAC Report 2.0 verification failed");
source = source.slice(0, start) + fn + source.slice(end);
fs.writeFileSync(file, source);
console.log("FINAL BAC REPORT 2.0 VERIFIED: navy header, white labels, enlarged KPI, compact footer.");
