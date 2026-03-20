import { useState } from "react";
import "./styles/main.css";
import { useRecords } from "./hooks/useRecords";
import { ToastProvider, useToast } from "./contexts/ToastContext";
import Sidebar     from "./components/layout/Sidebar";
import Topbar      from "./components/layout/Topbar";
import Dashboard   from "./features/dashboard/Dashboard";
import MasterSheet from "./features/master/MasterSheet";
import AgeGroupTab from "./features/agegroups/AgeGroupTab";
import FilterTab   from "./features/filter/FilterTab";
import RecycleBin  from "./features/recycle/RecycleBin";
import Settings    from "./features/settings/Settings";
import VisitModal  from "./features/master/VisitModal";

const AGE_PAGES = ["u1m","1m1y","1y2y","2y5y"];

function AppInner() {
  const [page,        setPage]       = useState("dashboard");
  const [sidebar,     setSidebar]    = useState(true);
  const [globalVisit, setGlobalVisit]= useState(null); // record opened from age group tab

  const { showToast } = useToast();

  const {
    records, recycleBin, area,
    addRecord, updateRecord, deleteRecord,
    restoreRecord, permanentDelete, emptyRecycleBin,
    importRecords, updateArea, reorderAll, nextSlno,
  } = useRecords();

  const wrappedAdd = (rec) => { addRecord(rec); showToast("✓ Record added — SL numbers reordered by DOB"); };
  const wrappedDel = (slno) => { deleteRecord(slno); showToast("Moved to recycle bin","error"); };

  const handleVisitUpdate = (slno, patch) => {
    updateRecord(slno, patch);
    if (globalVisit?.slno === slno) setGlobalVisit(prev => ({ ...prev, ...patch }));
  };

  return (
    <div className="app-shell">
      <Sidebar
        active={page} onNavigate={setPage}
        records={records} recycleBin={recycleBin}
        area={area} isOpen={sidebar}
      />
      {sidebar && typeof window !== "undefined" && window.innerWidth <= 1024 && (
        <div onClick={() => setSidebar(false)}
          style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.35)", zIndex:95 }} />
      )}

      <div className="main-area">
        <Topbar
          page={page}
          onToggleSidebar={() => setSidebar(v => !v)}
          records={records} area={area}
          onImport={importRecords}
        />
        <div className="content-area">
          {page === "dashboard" && (
            <Dashboard records={records} onNavigate={setPage} />
          )}
          {page === "master" && (
            <MasterSheet
              records={records} addRecord={wrappedAdd}
              updateRecord={updateRecord} deleteRecord={wrappedDel}
              importRecords={importRecords}
              nextSlno={nextSlno} area={area}
            />
          )}
          {AGE_PAGES.includes(page) && (
            <AgeGroupTab
              groupKey={page}
              records={records}
              area={area}
              onOpenVisit={rec => setGlobalVisit(rec)}
            />
          )}
          {page === "day14" && (
            <FilterTab records={records} milestoneKey="day14" milestoneLabel="Day 14" icon="🩺" area={area} />
          )}
          {page === "day42" && (
            <FilterTab records={records} milestoneKey="day42" milestoneLabel="Day 42" icon="✅" area={area} />
          )}
          {page === "recycle" && (
            <RecycleBin recycleBin={recycleBin} restoreRecord={restoreRecord}
              permanentDelete={permanentDelete} emptyRecycleBin={emptyRecycleBin} />
          )}
          {page === "settings" && (
            <Settings area={area} updateArea={updateArea}
              records={records} recycleBin={recycleBin}
              emptyRecycleBin={emptyRecycleBin} reorderAll={reorderAll} />
          )}
        </div>
      </div>

      {/* Global visit modal — opened from age group tabs */}
      {globalVisit && (
        <VisitModal
          record={records.find(r => r.slno === globalVisit.slno) || globalVisit}
          onUpdate={handleVisitUpdate}
          onClose={() => setGlobalVisit(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return <ToastProvider><AppInner /></ToastProvider>;
}
