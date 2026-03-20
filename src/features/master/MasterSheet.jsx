import { useState, useMemo } from "react";
import { calcSchedule, fmtDisplay, todayYMD } from "../../utils/dateUtils";
import DateChip from "../../components/common/DateChip";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import VisitModal from "./VisitModal";
import BulkImport from "../bulk/BulkImport";
import { exportToCSV, printTable } from "../../utils/exportUtils";
import { useToast } from "../../contexts/ToastContext";

const MILESTONES = [
  { key: "day1",  label: "Day 1"  },
  { key: "day3",  label: "Day 3"  },
  { key: "day7",  label: "Day 7"  },
  { key: "day14", label: "Day 14" },
  { key: "day21", label: "Day 21" },
  { key: "day28", label: "Day 28" },
  { key: "day42", label: "Day 42" },
];

const PAGE_SIZES = [10, 20, 50, 100];
const EMPTY = { childName: "", parentName: "", gender: "Male", dob: "" };

function EditModal({ record, onSave, onClose }) {
  const [form, setForm] = useState({ ...record });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const handleSave = () => {
    if (!form.childName.trim() || !form.parentName.trim() || !form.dob) return;
    onSave({ ...form, scheduleDates: calcSchedule(form.dob) });
  };
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="dialog" style={{ width: 540 }}>
        <div className="dialog-head">
          <span className="dialog-title">Edit — SL #{String(record.slno).padStart(3, "0")}</span>
          <button className="dialog-close" onClick={onClose}>✕</button>
        </div>
        <div className="dialog-body">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[["childName","Child's Name","text"],["parentName","Parent / Guardian","text"],["dob","Date of Birth","date"]].map(([k,lbl,type]) => (
              <div className="field" key={k}>
                <label>{lbl}</label>
                <input type={type} value={form[k]||""} max={type==="date"?todayYMD():undefined}
                  onChange={e => set(k, e.target.value)} />
              </div>
            ))}
            <div className="field">
              <label>Gender</label>
              <select value={form.gender} onChange={e => set("gender", e.target.value)}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Notes / Remarks</label>
            <input placeholder="e.g. Premature, low birth weight, referred to CHC…"
              value={form.notes||""} onChange={e => set("notes", e.target.value)} />
          </div>
          {form.dob && (
            <div style={{ marginTop:12, padding:"9px 12px", background:"var(--green-light)", borderRadius:8, fontSize:12, color:"var(--text2)" }}>
              Recalculated: Day 1 → {fmtDisplay(calcSchedule(form.dob).day1)} &nbsp;·&nbsp; Day 42 → {fmtDisplay(calcSchedule(form.dob).day42)}
            </div>
          )}
        </div>
        <div className="dialog-foot">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-green btn-sm" onClick={handleSave}>✓ Save Changes</button>
        </div>
      </div>
    </div>
  );
}

function checkDuplicate(records, name, dob) {
  return records.find(r =>
    r.childName.trim().toLowerCase() === name.trim().toLowerCase() && r.dob === dob
  );
}

export default function MasterSheet({ records, addRecord, updateRecord, deleteRecord, importRecords, nextSlno, area }) {
  const { showToast } = useToast();

  const [form,     setForm]     = useState(EMPTY);
  const [error,    setError]    = useState("");
  const [dupWarn,  setDupWarn]  = useState(null);
  const [search,   setSearch]   = useState("");
  const [filter,   setFilter]   = useState("all");
  const [confirm,  setConfirm]  = useState(null);
  const [editing,  setEditing]  = useState(null);
  const [visiting, setVisiting] = useState(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [sortF,    setSortF]    = useState("slno");
  const [sortD,    setSortD]    = useState("asc");
  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setError(""); setDupWarn(null); };

  const today = todayYMD();
  const isAnyOverdue = (r) =>
    MILESTONES.some(m => r.scheduleDates?.[m.key] && r.scheduleDates[m.key] < today && !r.visits?.[m.key]?.done);
  const visitPct = (r) => Math.round((MILESTONES.filter(m => r.visits?.[m.key]?.done).length / 7) * 100);

  const handleAdd = () => {
    if (!form.childName.trim())  return setError("Child name is required.");
    if (!form.parentName.trim()) return setError("Parent / guardian name is required.");
    if (!form.dob)               return setError("Date of birth is required.");
    if (form.dob > today)        return setError("DOB cannot be in the future.");
    const dup = checkDuplicate(records, form.childName, form.dob);
    if (dup && !dupWarn) {
      setDupWarn(`"${dup.childName}" (SL #${String(dup.slno).padStart(3,"0")}) has the same name and DOB. Add anyway?`);
      return;
    }
    setError(""); setDupWarn(null);
    addRecord({ childName: form.childName.trim(), parentName: form.parentName.trim(), gender: form.gender, dob: form.dob, scheduleDates: calcSchedule(form.dob), visits: {}, notes: "" });
    setForm(EMPTY);
  };

  const handleSort = (field) => {
    if (sortF === field) setSortD(d => d === "asc" ? "desc" : "asc");
    else { setSortF(field); setSortD("asc"); }
    setPage(1);
  };

  const processed = useMemo(() => {
    let list = [...records];
    if (filter === "male")     list = list.filter(r => r.gender === "Male");
    if (filter === "female")   list = list.filter(r => r.gender === "Female");
    if (filter === "overdue")  list = list.filter(r => isAnyOverdue(r));
    if (filter === "complete") list = list.filter(r => visitPct(r) === 100);
    if (filter === "notes")    list = list.filter(r => r.notes?.trim());
    const q = search.toLowerCase();
    if (q) list = list.filter(r =>
      r.childName.toLowerCase().includes(q) ||
      r.parentName.toLowerCase().includes(q) ||
      String(r.slno).includes(q) ||
      r.notes?.toLowerCase().includes(q)
    );
    list.sort((a, b) => {
      let av = a[sortF], bv = b[sortF];
      if (sortF === "slno") { av = Number(av); bv = Number(bv); }
      if (av < bv) return sortD === "asc" ? -1 : 1;
      if (av > bv) return sortD === "asc" ?  1 : -1;
      return 0;
    });
    return list;
  }, [records, search, filter, sortF, sortD]);

  const totalPages = Math.max(1, Math.ceil(processed.length / pageSize));
  const safePage   = Math.min(page, totalPages);
  const paged      = processed.slice((safePage - 1) * pageSize, safePage * pageSize);

  const pageNums = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
    .reduce((acc, p, i, arr) => { if (i > 0 && p - arr[i-1] > 1) acc.push("…"); acc.push(p); return acc; }, []);

  const SortTh = ({ field, className = "", children, style }) => (
    <th className={className} style={{ cursor:"pointer", userSelect:"none", ...style }} onClick={() => handleSort(field)}>
      {children}{sortF === field ? (sortD === "asc" ? " ↑" : " ↓") : ""}
    </th>
  );

  const handleEditSave = (updated) => { updateRecord(updated.slno, updated); setEditing(null); showToast("✓ Record updated"); };
  const handleVisitUpdate = (slno, patch) => {
    updateRecord(slno, patch);
    setVisiting(prev => prev?.slno === slno ? { ...prev, ...patch } : prev);
  };

  const handleForceDupAdd = () => {
    setDupWarn(null);
    addRecord({ childName: form.childName.trim(), parentName: form.parentName.trim(), gender: form.gender, dob: form.dob, scheduleDates: calcSchedule(form.dob), visits: {}, notes: "" });
    setForm(EMPTY);
  };

  return (
    <div>
      {/* ── Entry Form ── */}
      <div className="entry-card">
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
          <div className="section-label" style={{ marginBottom:0 }}>Add New Record</div>
          <button className="btn btn-ghost btn-sm" onClick={() => setBulkOpen(true)}>📋 Bulk Entry</button>
        </div>
        <div className="form-row">
          <div className="field">
            <label>SL No.</label>
            <input value={String(nextSlno).padStart(3,"0")} disabled />
          </div>
          <div className="field">
            <label>Child's Name *</label>
            <input placeholder="e.g. Ayan Das" value={form.childName}
              onChange={e => set("childName", e.target.value)} onKeyDown={e => e.key==="Enter"&&handleAdd()} />
          </div>
          <div className="field">
            <label>Mother / Father Name *</label>
            <input placeholder="e.g. Priya Das" value={form.parentName}
              onChange={e => set("parentName", e.target.value)} onKeyDown={e => e.key==="Enter"&&handleAdd()} />
          </div>
          <div className="field">
            <label>Gender</label>
            <select value={form.gender} onChange={e => set("gender", e.target.value)}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div className="field">
            <label>Date of Birth *</label>
            <input type="date" value={form.dob} max={today} onChange={e => set("dob", e.target.value)} />
          </div>
        </div>
        {error && <div className="error-msg">⚠ {error}</div>}
        {dupWarn && (
          <div className="dup-warn">
            ⚠ Possible duplicate: {dupWarn}
            <div style={{ display:"flex", gap:8, marginTop:8 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setDupWarn(null)}>Cancel</button>
              <button className="btn btn-sm" style={{ background:"var(--amber)", color:"#fff" }} onClick={handleForceDupAdd}>Add Anyway</button>
            </div>
          </div>
        )}
        <div className="form-actions">
          <button className="btn btn-ghost btn-sm" onClick={() => { setForm(EMPTY); setError(""); setDupWarn(null); }}>Reset</button>
          <button className="btn btn-green btn-sm" onClick={handleAdd}>＋ Add Record</button>
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div className="toolbar" style={{ marginBottom:12 }}>
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input placeholder="Search name, SL no, notes…" value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="filter-pills">
          {[["all","All"],["male","♂ Male"],["female","♀ Female"],["overdue","⚠ Overdue"],["complete","✓ Done"],["notes","📝 Notes"]].map(([v,l]) => (
            <button key={v} className={`pill${filter===v?" active":""}`} onClick={() => { setFilter(v); setPage(1); }}>{l}</button>
          ))}
        </div>
        <span className="result-count">{processed.length} / {records.length}</span>
        <button className="btn btn-ghost btn-sm" onClick={() => { exportToCSV(records, area); showToast("✓ CSV exported"); }}>⬇ CSV</button>
        <button className="btn btn-ghost btn-sm" onClick={() => printTable(records, area)}>🖨 Print</button>
      </div>

      {/* ── Table ── */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <SortTh field="slno" className="sticky-1 th">SL</SortTh>
                <SortTh field="childName" className="sticky-2 th">Child's Name</SortTh>
                <th>Parent / Guardian</th>
                <th className="center">Gender</th>
                <SortTh field="dob" style={{ minWidth:110 }}>DOB</SortTh>
                {MILESTONES.map(m => <th key={m.key} className="col-milestone">{m.label}</th>)}
                <th className="center" style={{ minWidth:80 }}>Done</th>
                <th className="center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={5 + MILESTONES.length + 2} style={{ padding:"3rem", textAlign:"center" }}>
                    <div className="empty-state" style={{ padding:0 }}>
                      <div className="empty-icon">📋</div>
                      <div className="empty-title">{search||filter!=="all"?"No matching records":"No records yet"}</div>
                      <div className="empty-sub">{search||filter!=="all"?"Try adjusting your search or filter.":"Add a newborn above or use Bulk Entry."}</div>
                    </div>
                  </td>
                </tr>
              ) : paged.map(r => {
                const pct  = visitPct(r);
                const over = isAnyOverdue(r);
                return (
                  <tr key={r.slno}>
                    <td className="sticky-1">{String(r.slno).padStart(3,"0")}</td>
                    <td className="sticky-2" style={{ fontWeight:600 }}>
                      <span style={{ cursor:"pointer", color:"var(--text)" }} onClick={() => setVisiting(r)}>
                        {r.childName}
                      </span>
                      {over && <span title="Has overdue visits" style={{ marginLeft:5, fontSize:10, color:"var(--red)" }}>⚠</span>}
                      {r.notes && <span title={r.notes} style={{ marginLeft:5, fontSize:10, color:"var(--amber)" }}>📝</span>}
                    </td>
                    <td>{r.parentName}</td>
                    <td className="center">
                      <span className={r.gender==="Male"?"gender-m":"gender-f"}>
                        {r.gender==="Male"?"♂ M":"♀ F"}
                      </span>
                    </td>
                    <td style={{ fontFamily:"var(--mono)", fontSize:12 }}>{fmtDisplay(r.dob)}</td>
                    {MILESTONES.map(m => {
                      const done = r.visits?.[m.key]?.done;
                      const wt   = r.visits?.[m.key]?.weight;
                      return (
                        <td key={m.key} className="col-milestone">
                          {done ? (
                            <span className="chip chip-done" title={`Visited: ${fmtDisplay(r.visits[m.key].visitDate)}${wt ? " · " + wt + " kg" : ""}`}>
                              ✓
                            </span>
                          ) : (
                            <DateChip ymd={r.scheduleDates?.[m.key]} />
                          )}
                        </td>
                      );
                    })}
                    <td className="center">
                      <div className="mini-progress" title={`${pct}% visits done`}>
                        <div className="mini-progress-bar" style={{ width:`${pct}%`, background:pct===100?"var(--green)":pct>50?"var(--amber)":"var(--red)" }} />
                        <span className="mini-progress-label">{pct}%</span>
                      </div>
                    </td>
                    <td className="center">
                      <div className="action-cell">
                        <button className="icon-btn" onClick={() => setVisiting(r)} title="Record visits">📋</button>
                        <button className="icon-btn" onClick={() => setEditing(r)} title="Edit">✏</button>
                        <button className="icon-btn del" onClick={() => setConfirm(r.slno)} title="Delete">✕</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* ── Footer with pagination ── */}
        <div className="table-footer" style={{ flexWrap:"wrap", gap:8 }}>
          <div style={{ display:"flex", gap:14, alignItems:"center" }}>
            <span>Total: <strong>{records.length}</strong></span>
            <span style={{ color:"var(--blue)" }}>♂ <strong>{records.filter(r=>r.gender==="Male").length}</strong></span>
            <span style={{ color:"var(--pink)" }}>♀ <strong>{records.filter(r=>r.gender==="Female").length}</strong></span>
            <span style={{ color:"var(--green)" }}>✓ <strong>{records.filter(r=>visitPct(r)===100).length}</strong> done</span>
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}
              style={{ padding:"3px 6px", border:"1px solid var(--border)", borderRadius:6, fontSize:12, background:"var(--bg2)", color:"var(--text)" }}>
              {PAGE_SIZES.map(s => <option key={s} value={s}>{s} / page</option>)}
            </select>
            <div className="pagination">
              <button disabled={safePage===1} onClick={() => setPage(1)}>«</button>
              <button disabled={safePage===1} onClick={() => setPage(p => Math.max(1,p-1))}>‹</button>
              {pageNums.map((p, i) => p==="…" ? (
                <span key={`e${i}`} style={{ padding:"0 4px", color:"var(--text3)", fontSize:13 }}>…</span>
              ) : (
                <button key={p} className={safePage===p?"page-active":""} onClick={() => setPage(p)}>{p}</button>
              ))}
              <button disabled={safePage===totalPages} onClick={() => setPage(p => Math.min(totalPages,p+1))}>›</button>
              <button disabled={safePage===totalPages} onClick={() => setPage(totalPages)}>»</button>
            </div>
            <span style={{ fontSize:11, color:"var(--text3)", whiteSpace:"nowrap" }}>
              {safePage}/{totalPages}
            </span>
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      {confirm!==null && (
        <ConfirmDialog
          title="Delete Record?"
          message={`Delete "${records.find(r=>r.slno===confirm)?.childName}"? It will move to the Recycle Bin.`}
          onConfirm={() => { deleteRecord(confirm); setConfirm(null); showToast("Moved to recycle bin","error"); }}
          onClose={() => setConfirm(null)}
        />
      )}
      {editing && <EditModal record={editing} onSave={handleEditSave} onClose={() => setEditing(null)} />}
      {visiting && <VisitModal record={visiting} onUpdate={handleVisitUpdate} onClose={() => setVisiting(null)} />}
      {bulkOpen && <BulkImport onImport={importRecords} onClose={() => setBulkOpen(false)} existingRecords={records} />}
    </div>
  );
}
