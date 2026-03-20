import { getAgeGroup } from "../../utils/dateUtils";

const NAV = [
  { section: "Main" },
  { id: "dashboard", icon: "▦",  label: "Dashboard" },
  { id: "master",    icon: "📋", label: "Master Sheet" },
  { section: "Age Groups" },
  { id: "u1m",   icon: "👶", label: "< 1 Month",   groupKey: "u1m"   },
  { id: "1m1y",  icon: "🍼", label: "1M – 1 Year", groupKey: "1m1y"  },
  { id: "1y2y",  icon: "🐥", label: "1 – 2 Years", groupKey: "1y2y"  },
  { id: "2y5y",  icon: "🌱", label: "2 – 5 Years", groupKey: "2y5y"  },
  { section: "Monthly Filters" },
  { id: "day14", icon: "🩺", label: "14-Day Due" },
  { id: "day42", icon: "✅", label: "42-Day Due" },
  { section: "Manage" },
  { id: "recycle",  icon: "🗑", label: "Recycle Bin" },
  { id: "settings", icon: "⚙",  label: "Settings" },
];

export default function Sidebar({ active, onNavigate, records, recycleBin, area, isOpen }) {
  const today = new Date();
  const d = today.getDate(), m = today.getMonth(), y = today.getFullYear();
  let ashaStart, ashaEnd;
  if (d <= 20) {
    const pm = m === 0 ? 11 : m - 1;
    const py = m === 0 ? y - 1 : y;
    ashaStart = new Date(py, pm, 21); ashaEnd = new Date(y, m, 20);
  } else {
    const nm = m === 11 ? 0 : m + 1;
    const ny = m === 11 ? y + 1 : y;
    ashaStart = new Date(y, m, 21); ashaEnd = new Date(ny, nm, 20);
  }
  const inRange = (ymd) => {
    if (!ymd) return false;
    const dd = new Date(ymd + "T00:00:00");
    return dd >= ashaStart && dd <= ashaEnd;
  };

  const total = records.length;
  const c14   = records.filter(r => inRange(r.scheduleDates?.day14)).length;
  const c42   = records.filter(r => inRange(r.scheduleDates?.day42)).length;
  const cBin  = recycleBin?.length || 0;

  // Age group counts
  const ageCounts = {};
  records.forEach(r => {
    const g = getAgeGroup(r.dob);
    if (g) ageCounts[g] = (ageCounts[g] || 0) + 1;
  });

  const badges = {
    master:  total,
    day14:   c14,
    day42:   c42,
    recycle: cBin,
    u1m:   ageCounts["u1m"]   || 0,
    "1m1y":ageCounts["1m1y"] || 0,
    "1y2y":ageCounts["1y2y"] || 0,
    "2y5y":ageCounts["2y5y"] || 0,
  };

  return (
    <aside className={`sidebar${isOpen ? "" : " collapsed"}`}>
      <div className="sidebar-brand">
        <div className="brand-icon">🏥</div>
        <div>
          <div className="brand-title">HBNC Tracker</div>
          <div className="brand-sub">ASHA Worker Portal</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {NAV.map((n, i) =>
          n.section ? (
            <div key={i} className="nav-section">{n.section}</div>
          ) : (
            <button
              key={n.id}
              className={`nav-item${active === n.id ? " active" : ""}`}
              onClick={() => onNavigate(n.id)}
            >
              <span className="nav-icon">{n.icon}</span>
              <span>{n.label}</span>
              {badges[n.id] > 0 && (
                <span className="nav-badge">{badges[n.id]}</span>
              )}
            </button>
          )
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-stat">
          <div className="sidebar-stat-label">Total Babies Tracked</div>
          <div className="sidebar-stat-val">{total}</div>
          <div className="sidebar-stat-sub">
            {c14} Day-14 · {c42} Day-42 due
          </div>
        </div>
        <div className="sidebar-meta">
          ASHA: {area?.ashaName || "—"}<br />
          ANM: {area?.anmName || "—"}<br />
          {area?.village || "—"}, {area?.block || "—"}
        </div>
      </div>
    </aside>
  );
}
