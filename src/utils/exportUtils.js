// ── Lightweight CSV/Excel export (no external deps) ──────────────────────────

function toCSVRow(cells) {
  return cells.map(c => {
    const s = String(c ?? "").replace(/"/g, '""');
    return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s}"` : s;
  }).join(",");
}

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ── Export to CSV ────────────────────────────────────────────────────────────
export function exportToCSV(records, area) {
  const areaLine = `District: ${area.district || "-"} | Block: ${area.block || "-"} | GP: ${area.gp || "-"} | Village: ${area.village || "-"} | Sub-Center: ${area.subcenter || "-"}`;

  const headers = [
    "SL No.", "Child Name", "Parent/Guardian", "Gender", "DOB",
    "Day 1", "Day 3", "Day 7", "Day 14", "Day 21", "Day 28", "Day 42"
  ];

  const rows = records.map(r => [
    String(r.slno).padStart(3,"0"),
    r.childName,
    r.parentName,
    r.gender,
    r.dob,
    r.scheduleDates?.day1  || "",
    r.scheduleDates?.day3  || "",
    r.scheduleDates?.day7  || "",
    r.scheduleDates?.day14 || "",
    r.scheduleDates?.day21 || "",
    r.scheduleDates?.day28 || "",
    r.scheduleDates?.day42 || "",
  ]);

  const csv = [
    toCSVRow(["HBNC TRACKER – NHM India"]),
    toCSVRow([areaLine]),
    toCSVRow([`Exported: ${new Date().toLocaleString("en-IN")}`]),
    "",
    toCSVRow(headers),
    ...rows.map(toCSVRow),
    "",
    toCSVRow(["Total Records", records.length]),
  ].join("\n");

  downloadBlob("\uFEFF" + csv, "HBNC_Master_Sheet.csv", "text/csv;charset=utf-8;");
}

// ── Export Day-14 or Day-42 filtered CSV ────────────────────────────────────
export function exportFilteredCSV(filtered, milestoneKey, milestoneLabel, rangeLabel, area) {
  const areaLine = `District: ${area.district || "-"} | Block: ${area.block || "-"} | Village: ${area.village || "-"}`;

  const headers = ["SL No.", "Child Name", "Parent/Guardian", "Gender", "DOB", `${milestoneLabel} Visit Date`];

  const rows = filtered.map(r => [
    String(r.slno).padStart(3,"0"),
    r.childName,
    r.parentName,
    r.gender,
    r.dob,
    r.scheduleDates?.[milestoneKey] || "",
  ]);

  const csv = [
    toCSVRow([`HBNC – ${milestoneLabel} Due List`]),
    toCSVRow([areaLine]),
    toCSVRow([`ASHA Period: ${rangeLabel}`]),
    toCSVRow([`Exported: ${new Date().toLocaleString("en-IN")}`]),
    "",
    toCSVRow(headers),
    ...rows.map(toCSVRow),
    "",
    toCSVRow(["Total Due", filtered.length]),
  ].join("\n");

  const filename = `HBNC_${milestoneLabel.replace(" ","")}_Due.csv`;
  downloadBlob("\uFEFF" + csv, filename, "text/csv;charset=utf-8;");
}

// ── Print / PDF via browser print dialog ────────────────────────────────────
export function printTable(records, area, mode = "master") {
  const areaStr = `${area.district || ""} · ${area.block || ""} · ${area.village || ""}`;
  const dateStr = new Date().toLocaleDateString("en-IN", { day:"2-digit", month:"long", year:"numeric" });

  const MILESTONES = ["day1","day3","day7","day14","day21","day28","day42"];
  const M_LABELS   = ["Day 1","Day 3","Day 7","Day 14","Day 21","Day 28","Day 42"];

  const rows = records.map(r => `
    <tr>
      <td>${String(r.slno).padStart(3,"0")}</td>
      <td>${r.childName}</td>
      <td>${r.parentName}</td>
      <td>${r.gender === "Male" ? "M" : "F"}</td>
      <td>${r.dob}</td>
      ${MILESTONES.map(k => `<td>${r.scheduleDates?.[k] || "—"}</td>`).join("")}
    </tr>`).join("");

  const html = `<!DOCTYPE html><html><head>
  <meta charset="UTF-8"/>
  <title>HBNC Master Sheet</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 10px; color: #000; }
    h2   { font-size: 14px; margin: 0 0 2px; }
    h3   { font-size: 11px; font-weight: normal; color: #555; margin: 0 0 8px; }
    .meta { font-size: 9px; color: #777; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #0f2318; color: #fff; padding: 5px 6px; text-align: left; font-size: 9px; text-transform: uppercase; }
    td { padding: 4px 6px; border-bottom: 1px solid #ddd; }
    tr:nth-child(even) td { background: #f8f8f8; }
    .footer { margin-top: 12px; font-size: 9px; color: #aaa; text-align: right; }
    @media print { @page { margin: 12mm; size: A4 landscape; } }
  </style>
  </head><body>
  <h2>HBNC Tracker — Master Sheet</h2>
  <h3>Home Based Newborn Care · NHM India</h3>
  <div class="meta">${areaStr} &nbsp;|&nbsp; Printed: ${dateStr} &nbsp;|&nbsp; Total: ${records.length} records</div>
  <table>
    <thead><tr>
      <th>SL</th><th>Child Name</th><th>Parent</th><th>Sex</th><th>DOB</th>
      ${M_LABELS.map(l => `<th>${l}</th>`).join("")}
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="footer">HBNC Tracker · NHM India · Generated ${dateStr}</div>
  </body></html>`;

  const w = window.open("", "_blank", "width=1100,height=700");
  w.document.write(html);
  w.document.close();
  w.onload = () => { w.focus(); w.print(); };
}
