import { useState, useMemo } from "react";
import { getAshaRange, inRange, fmtRange, fmtDisplay, todayYMD } from "../../utils/dateUtils";
import { exportFilteredCSV } from "../../utils/exportUtils";
import { useToast } from "../../contexts/ToastContext";

// Navigate ASHA months: offset 0=current, -1=previous, +1=next
function getAshaRangeWithOffset(offset) {
  const today = new Date();
  // Move by offset months from the start of current ASHA month
  const { start: currStart } = getAshaRange(today);
  const shifted = new Date(currStart);
  shifted.setMonth(shifted.getMonth() + offset);
  // recalculate from a date inside that shifted ASHA month (use day 25 to safely be inside)
  const probe = new Date(shifted.getFullYear(), shifted.getMonth(), 25);
  return getAshaRange(probe);
}

export default function FilterTab({ records, milestoneKey, milestoneLabel, icon, area }) {
  const { showToast } = useToast();
  const [monthOffset, setMonthOffset] = useState(0);
  const [search, setSearch] = useState("");

  const { start, end } = getAshaRangeWithOffset(monthOffset);
  const rangeLabel = fmtRange(start, end);
  const todayStr   = todayYMD();
  const isCurrent  = monthOffset === 0;

  const allFiltered = useMemo(() =>
    records
      .filter(r => inRange(r.scheduleDates?.[milestoneKey], start, end))
      .sort((a, b) => {
        const da = a.scheduleDates?.[milestoneKey] || "";
        const db = b.scheduleDates?.[milestoneKey] || "";
        return da < db ? -1 : da > db ? 1 : 0;
      }),
    [records, milestoneKey, start, end]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return q ? allFiltered.filter(r =>
      r.childName.toLowerCase().includes(q) ||
      r.parentName.toLowerCase().includes(q) ||
      String(r.slno).includes(q)
    ) : allFiltered;
  }, [allFiltered, search]);

  const todayCount = allFiltered.filter(r => r.scheduleDates?.[milestoneKey] === todayStr).length;
  const upcoming   = allFiltered.filter(r => (r.scheduleDates?.[milestoneKey] || "") > todayStr).length;
  const pastCount  = allFiltered.filter(r => (r.scheduleDates?.[milestoneKey] || "") < todayStr && !(r.visits?.[milestoneKey]?.done)).length;
  const doneCount  = allFiltered.filter(r => r.visits?.[milestoneKey]?.done).length;

  const handleExport = () => {
    exportFilteredCSV(filtered, milestoneKey, milestoneLabel, rangeLabel, area);
    showToast("✓ CSV exported");
  };

  return (
    <div>
      {/* ── Month navigator ── */}
      <div className="month-nav">
        <button className="btn btn-ghost btn-sm" onClick={() => setMonthOffset(o => o - 1)}>‹ Prev</button>
        <div className="month-nav-center">
          <span className="month-nav-label">{isCurrent ? "Current ASHA Month" : monthOffset < 0 ? `${Math.abs(monthOffset)} month${Math.abs(monthOffset)>1?"s":""} ago` : `${monthOffset} month${monthOffset>1?"s":""} ahead`}</span>
          <span className="month-nav-range">{rangeLabel}</span>
        </div>
        {monthOffset < 3 && <button className="btn btn-ghost btn-sm" onClick={() => setMonthOffset(o => o + 1)}>Next ›</button>}
        {monthOffset !== 0 && <button className="btn btn-green btn-sm" onClick={() => setMonthOffset(0)}>Today</button>}
      </div>

      {/* ── ASHA banner ── */}
      <div className="asha-banner">
        <div className="asha-banner-icon">{icon}</div>
        <div className="asha-banner-info">
          <div className="asha-banner-label">{isCurrent ? "Current ASHA Reporting Month" : "Historical View"}</div>
          <div className="asha-banner-period">{rangeLabel}</div>
        </div>
        <div className="asha-banner-count" style={{ marginRight:8 }}>
          <div className="asha-count-num" style={{ color:"#fde68a" }}>{todayCount}</div>
          <div className="asha-count-lbl">Today</div>
        </div>
        <div className="asha-banner-count" style={{ marginRight:8 }}>
          <div className="asha-count-num">{upcoming}</div>
          <div className="asha-count-lbl">Upcoming</div>
        </div>
        <div className="asha-banner-count" style={{ marginRight:8 }}>
          <div className="asha-count-num" style={{ color:"#86efac" }}>{doneCount}</div>
          <div className="asha-count-lbl">Done ✓</div>
        </div>
        <div className="asha-banner-count">
          <div className="asha-count-num" style={{ color:"#fca5a5" }}>{pastCount}</div>
          <div className="asha-count-lbl">Overdue</div>
        </div>
      </div>

      {/* ── Mini stat row ── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10, marginBottom:14 }}>
        {[
          { label:"Total due this period", val:allFiltered.length, color:"var(--green)"  },
          { label:"Due today",             val:todayCount,          color:"var(--purple)" },
          { label:"Visit done ✓",          val:doneCount,           color:"var(--teal)"   },
          { label:"Overdue / past",        val:pastCount,           color:"var(--red)"    },
        ].map(({ label, val, color }) => (
          <div key={label} style={{ background:"var(--bg2)", border:"1px solid var(--border)", borderRadius:10, padding:"10px 14px", boxShadow:"var(--shadow-sm)" }}>
            <div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:".06em", color:"var(--text3)" }}>{label}</div>
            <div style={{ fontSize:22, fontWeight:800, color, fontFamily:"var(--mono)", marginTop:2 }}>{val}</div>
          </div>
        ))}
      </div>

      {/* ── Toolbar ── */}
      <div className="toolbar" style={{ marginBottom:12 }}>
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input placeholder={`Search ${milestoneLabel} records…`} value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        <span className="result-count">{filtered.length} record{filtered.length!==1?"s":""}</span>
        {filtered.length > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={handleExport}>⬇ Export CSV</button>
        )}
      </div>

      {/* ── Table ── */}
      <div className="table-card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">{search ? "🔍" : "🎉"}</div>
            <div className="empty-title">{search ? "No matches" : "No visits due"}</div>
            <div className="empty-sub">
              {search ? `No records matching "${search}" in this period.` : `No babies have a ${milestoneLabel} visit in ${rangeLabel}.`}
            </div>
          </div>
        ) : (
          <>
            <div className="table-scroll" style={{ maxHeight:"calc(100dvh - 420px)" }}>
              <table className="filter-table">
                <thead>
                  <tr>
                    <th>SL No.</th>
                    <th>Child's Name</th>
                    <th>Parent / Guardian</th>
                    <th className="center">Gender</th>
                    <th>Date of Birth</th>
                    <th>{milestoneLabel} Date</th>
                    <th className="center">Weight</th>
                    <th className="center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(r => {
                    const visitDate = r.scheduleDates?.[milestoneKey];
                    const isDone    = r.visits?.[milestoneKey]?.done;
                    const wt        = r.visits?.[milestoneKey]?.weight;
                    const isThisToday = visitDate === todayStr;
                    const isPast      = (visitDate || "") < todayStr;
                    return (
                      <tr key={r.slno}>
                        <td className="slno-col">{String(r.slno).padStart(3,"0")}</td>
                        <td style={{ fontWeight:600 }}>
                          {r.childName}
                          {r.notes && <span title={r.notes} style={{ marginLeft:5, fontSize:10, color:"var(--amber)" }}>📝</span>}
                        </td>
                        <td>{r.parentName}</td>
                        <td className="center">
                          <span className={r.gender==="Male"?"gender-m":"gender-f"}>
                            {r.gender==="Male"?"♂ M":"♀ F"}
                          </span>
                        </td>
                        <td style={{ fontFamily:"var(--mono)", fontSize:12 }}>{fmtDisplay(r.dob)}</td>
                        <td style={{ fontFamily:"var(--mono)", fontSize:12 }}>{fmtDisplay(visitDate)}</td>
                        <td className="center" style={{ fontFamily:"var(--mono)", fontSize:12, color:"var(--teal)" }}>
                          {wt ? `${wt} kg` : "—"}
                        </td>
                        <td className="center">
                          {isDone ? (
                            <span style={{ background:"var(--green-light)", color:"var(--green)", padding:"2px 10px", borderRadius:20, fontSize:11, fontWeight:700 }}>✓ DONE</span>
                          ) : isThisToday ? (
                            <span style={{ background:"var(--purple-light)", color:"var(--purple)", padding:"2px 10px", borderRadius:20, fontSize:11, fontWeight:700 }}>● TODAY</span>
                          ) : isPast ? (
                            <span style={{ background:"var(--red-light)", color:"var(--red)", padding:"2px 10px", borderRadius:20, fontSize:11, fontWeight:700 }}>OVERDUE</span>
                          ) : (
                            <span style={{ background:"var(--green-light)", color:"var(--green)", padding:"2px 10px", borderRadius:20, fontSize:11, fontWeight:700 }}>UPCOMING</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span>Showing <strong>{filtered.length}</strong> of {records.length} records</span>
              <span style={{ fontFamily:"var(--mono)", fontSize:10 }}>Period: {rangeLabel}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
