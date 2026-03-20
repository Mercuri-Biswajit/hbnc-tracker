import { useState, useMemo } from "react";
import { getAgeGroup, AGE_GROUP_META, calcAge, fmtDisplay, todayYMD } from "../../utils/dateUtils";
import DateChip from "../../components/common/DateChip";
import { useToast } from "../../contexts/ToastContext";

const MILESTONES = [
  { key: "day1",  label: "D1"  },
  { key: "day3",  label: "D3"  },
  { key: "day7",  label: "D7"  },
  { key: "day14", label: "D14" },
  { key: "day21", label: "D21" },
  { key: "day28", label: "D28" },
  { key: "day42", label: "D42" },
];

const PAGE_SIZES = [10, 20, 50];

function visitPct(r) {
  return Math.round((MILESTONES.filter(m => r.visits?.[m.key]?.done).length / 7) * 100);
}

function isAnyOverdue(r) {
  const t = todayYMD();
  return MILESTONES.some(m => r.scheduleDates?.[m.key] && r.scheduleDates[m.key] < t && !r.visits?.[m.key]?.done);
}

// CSV export for age group
function exportGroupCSV(records, groupLabel, area) {
  const areaStr = `${area?.district || ""} · ${area?.block || ""} · ${area?.village || ""}`;
  const header  = ["SL","Child Name","Parent","Gender","DOB","Age","D1","D3","D7","D14","D21","D28","D42","Visits Done"];
  const rows = records.map(r => [
    String(r.slno).padStart(3,"0"), r.childName, r.parentName, r.gender, r.dob, calcAge(r.dob),
    r.scheduleDates?.day1||"", r.scheduleDates?.day3||"", r.scheduleDates?.day7||"",
    r.scheduleDates?.day14||"", r.scheduleDates?.day21||"", r.scheduleDates?.day28||"",
    r.scheduleDates?.day42||"", `${MILESTONES.filter(m=>r.visits?.[m.key]?.done).length}/7`,
  ]);
  const csv = [
    `HBNC Tracker — ${groupLabel}`,
    areaStr,
    `Exported: ${new Date().toLocaleString("en-IN")}`,
    "",
    header.join(","),
    ...rows.map(r => r.map(c => `"${String(c??"")}"`).join(",")),
    "",
    `Total,${records.length}`,
  ].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = `HBNC_${groupLabel.replace(/\s/g,"_")}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AgeGroupTab({ groupKey, records, onOpenVisit, area }) {
  const { showToast } = useToast();
  const meta = AGE_GROUP_META[groupKey];

  const [search,   setSearch]   = useState("");
  const [filter,   setFilter]   = useState("all"); // all | overdue | complete | male | female
  const [sortF,    setSortF]    = useState("dob");
  const [sortD,    setSortD]    = useState("asc");
  const [page,     setPage]     = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Filter to this age group
  const groupRecords = useMemo(
    () => records.filter(r => getAgeGroup(r.dob) === groupKey),
    [records, groupKey]
  );

  // Stats for this group
  const stats = useMemo(() => ({
    total:    groupRecords.length,
    male:     groupRecords.filter(r => r.gender === "Male").length,
    female:   groupRecords.filter(r => r.gender === "Female").length,
    overdue:  groupRecords.filter(r => isAnyOverdue(r)).length,
    complete: groupRecords.filter(r => visitPct(r) === 100).length,
    avgPct:   groupRecords.length
      ? Math.round(groupRecords.reduce((s,r) => s + visitPct(r), 0) / groupRecords.length)
      : 0,
  }), [groupRecords]);

  const processed = useMemo(() => {
    let list = [...groupRecords];
    if (filter === "male")     list = list.filter(r => r.gender === "Male");
    if (filter === "female")   list = list.filter(r => r.gender === "Female");
    if (filter === "overdue")  list = list.filter(r => isAnyOverdue(r));
    if (filter === "complete") list = list.filter(r => visitPct(r) === 100);
    const q = search.toLowerCase();
    if (q) list = list.filter(r =>
      r.childName.toLowerCase().includes(q) ||
      r.parentName.toLowerCase().includes(q) ||
      String(r.slno).includes(q)
    );
    list.sort((a, b) => {
      let av = sortF === "slno" ? Number(a.slno) : a[sortF] ?? "";
      let bv = sortF === "slno" ? Number(b.slno) : b[sortF] ?? "";
      if (av < bv) return sortD === "asc" ? -1 : 1;
      if (av > bv) return sortD === "asc" ?  1 : -1;
      return 0;
    });
    return list;
  }, [groupRecords, filter, search, sortF, sortD]);

  const totalPages = Math.max(1, Math.ceil(processed.length / pageSize));
  const safePage   = Math.min(page, totalPages);
  const paged      = processed.slice((safePage - 1) * pageSize, safePage * pageSize);
  const pageNums   = Array.from({ length: totalPages }, (_, i) => i + 1)
    .filter(p => p === 1 || p === totalPages || Math.abs(p - safePage) <= 1)
    .reduce((acc, p, i, arr) => { if (i > 0 && p - arr[i-1] > 1) acc.push("…"); acc.push(p); return acc; }, []);

  const handleSort = (f) => {
    if (sortF === f) setSortD(d => d === "asc" ? "desc" : "asc");
    else { setSortF(f); setSortD("asc"); }
    setPage(1);
  };

  const SortTh = ({ field, children, className="", style }) => (
    <th className={className} style={{ cursor:"pointer", userSelect:"none", ...style }} onClick={() => handleSort(field)}>
      {children}{sortF === field ? (sortD === "asc" ? " ↑" : " ↓") : ""}
    </th>
  );

  return (
    <div>
      {/* ── Hero banner ── */}
      <div className="age-hero" style={{ borderColor: meta.color, background: `linear-gradient(135deg, ${meta.color}18 0%, ${meta.bg} 100%)` }}>
        <div className="age-hero-icon" style={{ background: meta.bg, border: `2px solid ${meta.color}40` }}>
          {groupKey === "u1m"  ? "👶" :
           groupKey === "1m1y" ? "🍼" :
           groupKey === "1y2y" ? "🐥" : "🌱"}
        </div>
        <div className="age-hero-info">
          <div className="age-hero-label" style={{ color: meta.color }}>{meta.label}</div>
          <div className="age-hero-sublabel">{meta.labelBn}</div>
        </div>
        <div className="age-hero-stats">
          {[
            { v: stats.total,    l: "Total"    },
            { v: stats.male,     l: "♂ Male"   },
            { v: stats.female,   l: "♀ Female" },
            { v: stats.overdue,  l: "Overdue"  },
            { v: stats.complete, l: "✓ Done"   },
            { v: stats.avgPct + "%", l: "Avg Done" },
          ].map(({ v, l }) => (
            <div className="age-hero-stat" key={l}>
              <div className="age-hero-stat-val" style={{ color: meta.color }}>{v}</div>
              <div className="age-hero-stat-lbl">{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div className="toolbar" style={{ marginBottom: 12 }}>
        <div className="search-box">
          <span className="search-icon">🔍</span>
          <input
            placeholder={`Search in ${meta.label}…`}
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <div className="filter-pills">
          {[["all","All"],["male","♂ Male"],["female","♀ Female"],["overdue","⚠ Overdue"],["complete","✓ Done"]].map(([v,l]) => (
            <button key={v} className={`pill${filter===v?" active":""}`}
              onClick={() => { setFilter(v); setPage(1); }}
              style={filter===v ? { background: meta.color, borderColor: meta.color } : {}}
            >{l}</button>
          ))}
        </div>
        <span className="result-count">{processed.length} / {stats.total}</span>
        <button className="btn btn-ghost btn-sm" onClick={() => { exportGroupCSV(groupRecords, meta.label, area); showToast("✓ CSV exported"); }}>
          ⬇ CSV
        </button>
      </div>

      {/* ── Table ── */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <SortTh field="slno" className="sticky-1 th">SL</SortTh>
                <SortTh field="childName" className="sticky-2 th">Child's Name</SortTh>
                <th>Parent</th>
                <th className="center">Sex</th>
                <SortTh field="dob" style={{ minWidth:105 }}>DOB</SortTh>
                <th style={{ minWidth:60 }}>Age</th>
                {MILESTONES.map(m => <th key={m.key} className="col-milestone">{m.label}</th>)}
                <th className="center" style={{ minWidth:72 }}>Done</th>
                <th className="center">Visits</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6 + MILESTONES.length + 2} style={{ padding:"3rem", textAlign:"center" }}>
                    <div className="empty-state" style={{ padding:0 }}>
                      <div className="empty-icon" style={{ fontSize:36 }}>
                        {groupKey==="u1m"?"👶":groupKey==="1m1y"?"🍼":groupKey==="1y2y"?"🐥":"🌱"}
                      </div>
                      <div className="empty-title">
                        {search || filter !== "all" ? "No matching records" : `No ${meta.label} babies`}
                      </div>
                      <div className="empty-sub">
                        {search || filter !== "all"
                          ? "Try adjusting your search or filter."
                          : `No babies in the ${meta.label} age group are currently registered.`}
                      </div>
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
                      <span style={{ cursor:"pointer" }} onClick={() => onOpenVisit(r)}>
                        {r.childName}
                      </span>
                      {over && <span style={{ marginLeft:5, fontSize:10, color:"var(--red)" }} title="Overdue visits">⚠</span>}
                      {r.notes && <span style={{ marginLeft:5, fontSize:10, color:"var(--amber)" }} title={r.notes}>📝</span>}
                    </td>
                    <td style={{ fontSize:12.5 }}>{r.parentName}</td>
                    <td className="center">
                      <span className={r.gender==="Male"?"gender-m":"gender-f"}>
                        {r.gender==="Male"?"♂ M":"♀ F"}
                      </span>
                    </td>
                    <td style={{ fontFamily:"var(--mono)", fontSize:12 }}>{fmtDisplay(r.dob)}</td>
                    <td>
                      <span className="age-badge" style={{ background: meta.bg, color: meta.color }}>
                        {calcAge(r.dob)}
                      </span>
                    </td>
                    {MILESTONES.map(m => {
                      const done = r.visits?.[m.key]?.done;
                      const wt   = r.visits?.[m.key]?.weight;
                      return (
                        <td key={m.key} className="col-milestone">
                          {done ? (
                            <span className="chip chip-done" title={wt ? `Weight: ${wt}kg` : "Visit done"}>✓</span>
                          ) : (
                            <DateChip ymd={r.scheduleDates?.[m.key]} />
                          )}
                        </td>
                      );
                    })}
                    <td className="center">
                      <div className="mini-progress" title={`${pct}%`}>
                        <div className="mini-progress-bar" style={{
                          width:`${pct}%`,
                          background: pct===100 ? "var(--green)" : pct>50 ? "var(--amber)" : "var(--red)"
                        }} />
                        <span className="mini-progress-label">{pct}%</span>
                      </div>
                    </td>
                    <td className="center">
                      <button className="icon-btn" onClick={() => onOpenVisit(r)} title="Open visit tracker">📋</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer + Pagination */}
        <div className="table-footer" style={{ flexWrap:"wrap", gap:8 }}>
          <div style={{ display:"flex", gap:14 }}>
            <span>Total: <strong>{stats.total}</strong></span>
            <span style={{ color:"var(--blue)"  }}>♂ <strong>{stats.male}</strong></span>
            <span style={{ color:"var(--pink)"  }}>♀ <strong>{stats.female}</strong></span>
            <span style={{ color:"var(--green)" }}>✓ <strong>{stats.complete}</strong></span>
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1); }}
              style={{ padding:"3px 6px", border:"1px solid var(--border)", borderRadius:6, fontSize:12, background:"var(--bg2)", color:"var(--text)" }}>
              {PAGE_SIZES.map(s => <option key={s} value={s}>{s}/page</option>)}
            </select>
            <div className="pagination">
              <button disabled={safePage===1} onClick={() => setPage(1)}>«</button>
              <button disabled={safePage===1} onClick={() => setPage(p => p-1)}>‹</button>
              {pageNums.map((p,i) => p==="…" ? (
                <span key={`e${i}`} style={{ padding:"0 4px", color:"var(--text3)", fontSize:13 }}>…</span>
              ) : (
                <button key={p} className={safePage===p?"page-active":""} onClick={() => setPage(p)}>{p}</button>
              ))}
              <button disabled={safePage===totalPages} onClick={() => setPage(p => p+1)}>›</button>
              <button disabled={safePage===totalPages} onClick={() => setPage(totalPages)}>»</button>
            </div>
            <span style={{ fontSize:11, color:"var(--text3)", whiteSpace:"nowrap" }}>{safePage}/{totalPages}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
