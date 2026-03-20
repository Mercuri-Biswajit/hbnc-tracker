import { useState, useRef } from "react";
import { exportToCSV, printTable } from "../../utils/exportUtils";
import { AGE_GROUP_META } from "../../utils/dateUtils";
import { useToast } from "../../contexts/ToastContext";

const PAGE_LABELS = {
  dashboard: "Dashboard",
  master:    "Master Sheet — HBNC Ledger",
  day14:     "14-Day Visit Due",
  day42:     "42-Day Visit Due",
  recycle:   "Recycle Bin",
  settings:  "Settings",
  u1m:       "< 1 Month",
  "1m1y":    "1 Month – 1 Year",
  "1y2y":    "1 – 2 Years",
  "2y5y":    "2 – 5 Years",
};

const AGE_PAGES = ["u1m","1m1y","1y2y","2y5y"];

export default function Topbar({ page, onToggleSidebar, records, area, onImport }) {
  const { showToast } = useToast();
  const [exportOpen, setExportOpen] = useState(false);
  const fileRef = useRef(null);

  const today = new Date();
  const dateStr = today.toLocaleDateString("en-IN",{ day:"2-digit", month:"short", year:"numeric" });

  const handleImportClick = () => fileRef.current?.click();
  const handleFile = (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    e.target.value = "";
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (Array.isArray(data)) { onImport(data); showToast(`✓ Imported ${data.length} records — SL reordered by DOB`); }
        else showToast("Invalid JSON format","error");
      } catch { showToast("Could not parse file","error"); }
    };
    reader.readAsText(file);
  };

  const handleExportCSV = () => {
    exportToCSV(records, area); showToast("✓ CSV exported"); setExportOpen(false);
  };
  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(records,null,2)],{type:"application/json"});
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a"); a.href=url; a.download="HBNC_Records_Backup.json"; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    showToast("✓ JSON backup exported"); setExportOpen(false);
  };
  const handlePrint = () => { printTable(records,area); setExportOpen(false); };

  const isAgePage = AGE_PAGES.includes(page);
  const ageMeta   = isAgePage ? AGE_GROUP_META[page] : null;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="menu-btn" onClick={onToggleSidebar} title="Toggle sidebar">☰</button>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <div className="page-title">{PAGE_LABELS[page] || ""}</div>
            {isAgePage && ageMeta && (
              <span className="topbar-tag" style={{ background:ageMeta.bg, color:ageMeta.color }}>
                {ageMeta.labelBn}
              </span>
            )}
          </div>
          <div className="page-sub">NHM India · Home Based Newborn Care · SL auto-sorted by DOB</div>
        </div>
      </div>

      <div className="topbar-right">
        <input type="file" ref={fileRef} accept=".json" onChange={handleFile} style={{ display:"none" }} />
        <button className="tb-btn tb-import" onClick={handleImportClick}>⬆ Import</button>
        <div style={{ position:"relative" }}>
          <button className="tb-btn tb-export" onClick={() => setExportOpen(v => !v)}>⬇ Export</button>
          {exportOpen && (
            <div className="export-menu" onMouseLeave={() => setExportOpen(false)}>
              <div className="export-section">📄 Data Export</div>
              <button onClick={handleExportCSV}>💾 CSV Spreadsheet</button>
              <button onClick={handleExportJSON}>📦 JSON Backup</button>
              <div className="export-divider" />
              <div className="export-section">🖨 Print</div>
              <button onClick={handlePrint}>📋 Print Master Sheet</button>
            </div>
          )}
        </div>
        <div className="topbar-date">{dateStr}</div>
      </div>
    </header>
  );
}
