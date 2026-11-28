const fs = require("fs");
const path = require("path");

const file = path.join(process.cwd(), "app/monitoring/page.tsx");
let s = fs.readFileSync(file, "utf8");
const start = s.indexOf("  async function generateReportImage() {");
const end = s.indexOf("  async function copyWaReport()", start);
if (start < 0 || end < 0) throw new Error("Screenshot generator not found; run after screenshot generator patches");
let fn = s.slice(start, end);

// Put the branch immediately after the measured date instead of using a fixed x-coordinate.
const oldDateBranch = `      ctx.fillStyle = "#64748b"; ctx.font = "700 17px Arial"; ctx.fillText(formatDate(waDate), brandX + 204, brandY + 98);
      ctx.fillStyle = "#1677a8"; ctx.font = "700 17px Arial"; ctx.fillText("•", brandX + 320, brandY + 98);
      ctx.fillStyle = "#64748b"; ctx.fillText(branchId === "all" ? "Semua Cabang" : nameOf(branches, branchId), brandX + 342, brandY + 98);`;
const newDateBranch = `      const dateLabel = formatDate(waDate);
      const branchLabel = branchId === "all" ? "Semua Cabang" : nameOf(branches, branchId);
      const dateX = brandX + 204;
      ctx.fillStyle = "#64748b"; ctx.font = "700 17px Arial"; ctx.textAlign = "left";
      ctx.fillText(dateLabel, dateX, brandY + 98);
      const branchDotX = dateX + ctx.measureText(dateLabel).width + 18;
      ctx.fillStyle = "#1677a8"; ctx.font = "700 17px Arial";
      ctx.fillText("•", branchDotX, brandY + 98);
      const branchX = branchDotX + 18;
      const branchMaxWidth = Math.max(80, (width - margin - 24) - branchX);
      ctx.save(); ctx.beginPath(); ctx.rect(branchX, brandY + 76, branchMaxWidth, 30); ctx.clip();
      ctx.fillStyle = "#64748b"; ctx.font = "700 17px Arial";
      ctx.fillText(branchLabel, branchX, brandY + 98);
      ctx.restore();`;
if (!fn.includes(oldDateBranch)) throw new Error("Date/branch header marker not found");
fn = fn.replace(oldDateBranch, newDateBranch);

// The top-right checklist legend is intentionally omitted from the report image.

// An indicator is only applicable when the activity was selected in Weekly Planning.
// When it was not selected, show a neutral dash (not a red missing mark).
const oldStates = `        const states: Array<"na" | "ok" | "no"> = simple
          ? ["na", "na", row.attendance ? "ok" : "no", "na", "na", "na", "na", "na", "na", "na"]
          : [row.topik_sub_topik_done ? "ok" : "no", row.attendance ? "ok" : "no", row.starchamps ? "ok" : "no", row.activity_score ? "ok" : "no", row.report_sessions ? "ok" : "no", row.foto_kbm ? "ok" : "no", row.report_wa ? "ok" : "no", ["Ada", "Online"].includes(String(row.gadget_collection_status || "")) ? "ok" : "no", (row.auvi_tv_status && row.auvi_tv_status !== "Tidak connect ke TV") ? "ok" : "no", (row.ld_status && row.ld_status !== "Belum report ke CMS") ? "ok" : "no"];`;
const newStates = `        const states: Array<"na" | "ok" | "no"> = simple
          ? ["na", "na", row.attendance ? "ok" : "no", "na", "na", "na", "na", "na", "na", "na"]
          : [row.topik_sub_topik_done ? "ok" : "no", row.attendance ? "ok" : "no", row.starchamps ? "ok" : "no", row.activity_score ? "ok" : "no", row.report_sessions ? "ok" : "no", row.foto_kbm ? "ok" : "no", row.report_wa ? "ok" : "no", ["Ada", "Online"].includes(String(row.gadget_collection_status || "")) ? "ok" : "no", !row.auvi_tv ? "na" : row.auvi_tv_status === "Connect ke TV" ? "ok" : "no", !row.ld ? "na" : row.ld_status === "Sudah report ke CMS" ? "ok" : "no"];`;
if (!fn.includes(oldStates)) throw new Error("AuVi/LD screenshot state marker not found");
fn = fn.replace(oldStates, newStates);

s = s.slice(0, start) + fn + s.slice(end);
fs.writeFileSync(file, s);
console.log("Fixed screenshot applicability markers, date/branch spacing, and checklist legend layout.");
