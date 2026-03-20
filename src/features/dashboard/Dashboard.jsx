import { useMemo } from "react";
import { getAshaRange, inRange, isOverdue, todayYMD, getAgeGroup, AGE_GROUP_META, calcAge } from "../../utils/dateUtils";

function MiniBar({ label, value, max, color }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="bar-row">
      <span className="bar-lbl">{label}</span>
      <div className="bar-track">
        <div className="bar-fill" style={{ width:`${pct}%`, background:color }} />
      </div>
      <span className="bar-val">{value}</span>
    </div>
  );
}

export default function Dashboard({ records, onNavigate }) {
  const today = new Date();
  const { start, end } = getAshaRange(today);
  const todayStr = todayYMD();

  const stats = useMemo(() => {
    const total   = records.length;
    const boys    = records.filter(r => r.gender === "Male").length;
    const girls   = records.filter(r => r.gender === "Female").length;
    const due14   = records.filter(r => inRange(r.scheduleDates?.day14, start, end)).length;
    const due42   = records.filter(r => inRange(r.scheduleDates?.day42, start, end)).length;
    const milestones = ["day1","day3","day7","day14","day21","day28","day42"];
    const overdueCount = records.filter(r =>
      milestones.some(k => r.scheduleDates?.[k] && isOverdue(r.scheduleDates[k]) && !r.visits?.[k]?.done)
    ).length;
    const doneAll  = records.filter(r => milestones.every(k => r.visits?.[k]?.done)).length;
    const today14  = records.filter(r => r.scheduleDates?.day14 === todayStr).length;
    const today42  = records.filter(r => r.scheduleDates?.day42 === todayStr).length;

    // Age group breakdown
    const ageCounts = { u1m:0, "1m1y":0, "1y2y":0, "2y5y":0, over5:0 };
    records.forEach(r => { const g = getAgeGroup(r.dob); if (g) ageCounts[g]++; });

    // Per-milestone visit completion
    const visitCov = milestones.map(k => ({
      label: k.replace("day","Day "),
      done:  records.filter(r => r.visits?.[k]?.done).length,
    }));

    // Recent 7 days
    const week = new Date(); week.setDate(week.getDate()-7);
    const recent = records.filter(r => r.dob && new Date(r.dob) >= week).length;

    return { total, boys, girls, due14, due42, overdueCount, doneAll, today14, today42, ageCounts, visitCov, recent };
  }, [records, start, end, todayStr]);

  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const rangeStr = `${start.getDate()} ${M[start.getMonth()]} – ${end.getDate()} ${M[end.getMonth()]} ${end.getFullYear()}`;

  const AGE_GROUPS = [
    { key:"u1m",   nav:"u1m"  },
    { key:"1m1y",  nav:"1m1y" },
    { key:"1y2y",  nav:"1y2y" },
    { key:"2y5y",  nav:"2y5y" },
  ];

  return (
    <div>
      {/* ── KPI cards ── */}
      <div className="dash-grid">
        {[
          { icon:"👶", label:"Total Babies",   val:stats.total,        cls:"c-green",  nav:"master"   },
          { icon:"♂",  label:"Male (ছেলে)",    val:stats.boys,         cls:"c-blue",   nav:"master"   },
          { icon:"♀",  label:"Female (মেয়ে)", val:stats.girls,        cls:"c-pink",   nav:"master"   },
          { icon:"🩺", label:"14-Day Due",     val:stats.due14,        cls:"c-amber",  nav:"day14"    },
          { icon:"✅", label:"42-Day Due",     val:stats.due42,        cls:"c-purple", nav:"day42"    },
          { icon:"⚠",  label:"Overdue Visits", val:stats.overdueCount, cls:"c-red",    nav:null       },
          { icon:"🎉", label:"All Done",       val:stats.doneAll,      cls:"c-green",  nav:null       },
          { icon:"🆕", label:"Added This Week",val:stats.recent,       cls:"c-blue",   nav:null       },
        ].map(({ icon, label, val, cls, nav }) => (
          <div key={label} className={`stat-card ${cls}`}
            style={{ cursor: nav ? "pointer" : "default" }}
            onClick={() => nav && onNavigate && onNavigate(nav)}
          >
            <div className="stat-icon">{icon}</div>
            <div className="stat-label">{label}</div>
            <div className="stat-value">{val}</div>
          </div>
        ))}
      </div>

      {/* ── Age group breakdown ── */}
      <div style={{ marginBottom:20 }}>
        <div className="section-label" style={{ marginBottom:10 }}>Age Group Breakdown</div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10 }}>
          {AGE_GROUPS.map(({ key, nav }) => {
            const meta = AGE_GROUP_META[key];
            const cnt  = stats.ageCounts[key] || 0;
            const pct  = stats.total > 0 ? Math.round((cnt/stats.total)*100) : 0;
            return (
              <div key={key} className="age-group-card"
                style={{ borderColor: meta.color, cursor:"pointer" }}
                onClick={() => onNavigate && onNavigate(nav)}
              >
                <div className="age-group-icon" style={{ background:meta.bg, color:meta.color }}>
                  {key==="u1m"?"👶":key==="1m1y"?"🍼":key==="1y2y"?"🐥":"🌱"}
                </div>
                <div className="age-group-label" style={{ color:meta.color }}>{meta.label}</div>
                <div className="age-group-sublabel">{meta.labelBn}</div>
                <div className="age-group-count" style={{ color:meta.color }}>{cnt}</div>
                <div className="age-group-bar-track">
                  <div className="age-group-bar-fill" style={{ width:`${pct}%`, background:meta.color }} />
                </div>
                <div className="age-group-pct">{pct}% of total</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── ASHA period banner ── */}
      <div className="asha-banner" style={{ marginBottom:20 }}>
        <div className="asha-banner-icon">📅</div>
        <div className="asha-banner-info">
          <div className="asha-banner-label">Current ASHA Reporting Month</div>
          <div className="asha-banner-period">{rangeStr}</div>
        </div>
        <div className="asha-banner-count" style={{ marginRight:8 }}>
          <div className="asha-count-num">{stats.due14}</div>
          <div className="asha-count-lbl">Day-14</div>
        </div>
        <div className="asha-banner-count" style={{ marginRight:8 }}>
          <div className="asha-count-num">{stats.due42}</div>
          <div className="asha-count-lbl">Day-42</div>
        </div>
        <div className="asha-banner-count">
          <div className="asha-count-num" style={{ color:"#fde68a" }}>{stats.today14 + stats.today42}</div>
          <div className="asha-count-lbl">Today</div>
        </div>
      </div>

      {/* ── Panels row ── */}
      <div className="dash-panels">
        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">Visit Completion Coverage</span>
            <span className="panel-tag">All {stats.total} babies</span>
          </div>
          <div className="panel-body">
            {stats.total === 0 ? (
              <div style={{ color:"var(--text3)", fontSize:13, textAlign:"center", padding:"1rem 0" }}>
                No records yet. Add babies from Master Sheet.
              </div>
            ) : stats.visitCov.map(({ label, done }) => (
              <MiniBar key={label} label={label} value={done} max={stats.total} color="var(--green)" />
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <span className="panel-title">Today's Activity</span>
            <span className="panel-tag">
              {new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short"})}
            </span>
          </div>
          <div className="panel-body">
            {[
              { label:"Day-14 visits today",  val:stats.today14,     color:"var(--amber)"  },
              { label:"Day-42 visits today",  val:stats.today42,     color:"var(--purple)" },
              { label:"Overdue visits",        val:stats.overdueCount,color:"var(--red)"    },
              { label:"Fully complete",        val:stats.doneAll,     color:"var(--green)"  },
              { label:"Added this week",       val:stats.recent,      color:"var(--teal)"   },
            ].map(({ label, val, color }) => (
              <div key={label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 0", borderBottom:"1px solid var(--border)" }}>
                <span style={{ fontSize:13, color:"var(--text2)" }}>{label}</span>
                <span style={{ fontFamily:"var(--mono)", fontWeight:800, color, fontSize:17 }}>{val}</span>
              </div>
            ))}
            <div style={{ marginTop:14, padding:"9px 12px", background:"var(--green-light)", borderRadius:8, fontSize:12, color:"var(--text2)" }}>
              <strong style={{ color:"var(--green)" }}>NHM Protocol:</strong> Visits at Day 1, 3, 7, 14, 21, 28, 42. SL numbers auto-arranged oldest→newest by DOB.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
