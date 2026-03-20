import { useState } from "react";
import { useToast } from "../../contexts/ToastContext";
import { getAgeGroup, AGE_GROUP_META } from "../../utils/dateUtils";

export default function Settings({ area, updateArea, records, recycleBin, emptyRecycleBin, reorderAll }) {
  const { showToast } = useToast();
  const [form, setForm]         = useState({ ...area });
  const [confirmClear, setCC]   = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => { updateArea(form); showToast("✓ Settings saved"); };

  const handleEmptyBin = () => { emptyRecycleBin(); setCC(false); showToast("Recycle bin emptied","error"); };

  const handleReorder = () => { reorderAll(); showToast("✓ SL numbers re-arranged by Date of Birth"); };

  const ageCounts = {};
  records.forEach(r => { const g = getAgeGroup(r.dob); if (g) ageCounts[g] = (ageCounts[g]||0)+1; });

  const stats = {
    total:   records.length,
    boys:    records.filter(r => r.gender==="Male").length,
    girls:   records.filter(r => r.gender==="Female").length,
    binSize: recycleBin.length,
    oldest:  records.length ? [...records].sort((a,b)=>a.dob<b.dob?-1:1)[0].dob : null,
    newest:  records.length ? [...records].sort((a,b)=>a.dob>b.dob?-1:1)[0].dob : null,
  };

  return (
    <div style={{ maxWidth:720 }}>

      {/* ── Area config ── */}
      <div className="settings-card">
        <div className="settings-card-head">
          <span className="settings-card-icon">📍</span>
          <div>
            <div className="settings-card-title">Area & ASHA Details</div>
            <div className="settings-card-sub">Configure location and worker information shown in reports</div>
          </div>
        </div>
        <div className="settings-grid">
          {[["district","District"],["block","Block"],["gp","Gram Panchayat"],["village","Village"],["subcenter","Sub-Center"]].map(([k,lbl]) => (
            <div className="field" key={k}>
              <label>{lbl}</label>
              <input value={form[k]||""} onChange={e => set(k,e.target.value)} placeholder={lbl} />
            </div>
          ))}
        </div>
        <div className="settings-card-sub" style={{ marginTop:16, marginBottom:8 }}>Worker Information</div>
        <div className="settings-grid">
          {[["ashaName","ASHA Worker Name"],["anmName","ANM Name"]].map(([k,lbl]) => (
            <div className="field" key={k}>
              <label>{lbl}</label>
              <input value={form[k]||""} onChange={e => set(k,e.target.value)} placeholder={lbl} />
            </div>
          ))}
        </div>
        <div style={{ marginTop:16 }}>
          <button className="btn btn-green" onClick={handleSave}>✓ Save Settings</button>
        </div>
      </div>

      {/* ── Data summary ── */}
      <div className="settings-card">
        <div className="settings-card-head">
          <span className="settings-card-icon">📊</span>
          <div>
            <div className="settings-card-title">Data Summary</div>
            <div className="settings-card-sub">Overview of all stored records</div>
          </div>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:14 }}>
          {[
            { label:"Total Records", val:stats.total,   color:"var(--green)"  },
            { label:"Male (ছেলে)",   val:stats.boys,    color:"var(--blue)"   },
            { label:"Female (মেয়ে)",val:stats.girls,   color:"var(--pink)"   },
            { label:"Recycle Bin",   val:stats.binSize, color:"var(--red)"    },
            { label:"Oldest DOB",    val:stats.oldest||"—", color:"var(--amber)" },
            { label:"Newest DOB",    val:stats.newest||"—", color:"var(--teal)"  },
          ].map(({ label, val, color }) => (
            <div key={label} style={{ background:"var(--bg)", borderRadius:8, padding:"12px 14px", border:"1px solid var(--border)" }}>
              <div style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:".06em", color:"var(--text3)", marginBottom:4 }}>{label}</div>
              <div style={{ fontSize:18, fontWeight:800, color, fontFamily:"var(--mono)" }}>{val}</div>
            </div>
          ))}
        </div>
        {/* Age group breakdown */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:10 }}>
          {["u1m","1m1y","1y2y","2y5y"].map(k => {
            const meta = AGE_GROUP_META[k];
            return (
              <div key={k} style={{ background:meta.bg, borderRadius:8, padding:"10px 12px", border:`1px solid ${meta.color}30`, textAlign:"center" }}>
                <div style={{ fontSize:11, fontWeight:700, color:meta.color }}>{meta.label}</div>
                <div style={{ fontSize:22, fontWeight:800, color:meta.color, fontFamily:"var(--mono)" }}>{ageCounts[k]||0}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Data tools ── */}
      <div className="settings-card">
        <div className="settings-card-head">
          <span className="settings-card-icon">🔧</span>
          <div>
            <div className="settings-card-title">Data Tools</div>
            <div className="settings-card-sub">Maintenance and organisation</div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 0", borderBottom:"1px solid var(--border)" }}>
          <div>
            <div style={{ fontSize:13, fontWeight:600 }}>Re-arrange SL Numbers by DOB</div>
            <div style={{ fontSize:12, color:"var(--text3)" }}>
              Reassigns SL #001 (oldest born) → #{records.length} (newest born). Happens automatically on every add/delete.
            </div>
          </div>
          <button className="btn btn-green btn-sm" onClick={handleReorder}>↕ Re-order Now</button>
        </div>
        <div style={{ marginTop:12, padding:"10px 14px", background:"var(--green-light)", borderRadius:8, fontSize:12, color:"var(--text2)" }}>
          <strong style={{ color:"var(--green)" }}>Auto-sort:</strong> SL numbers are automatically reassigned oldest→newest DOB every time you add, delete, edit DOB, or import records. Use "Re-order Now" if you imported via JSON backup from an older version.
        </div>
      </div>

      {/* ── About ── */}
      <div className="settings-card">
        <div className="settings-card-head">
          <span className="settings-card-icon">ℹ</span>
          <div>
            <div className="settings-card-title">About HBNC Tracker</div>
            <div className="settings-card-sub">Home Based Newborn Care · NHM India</div>
          </div>
        </div>
        <div style={{ fontSize:13, color:"var(--text2)", lineHeight:1.8 }}>
          <p>The <strong>HBNC protocol</strong> requires ASHA workers to visit every newborn at <strong>Day 1, 3, 7, 14, 21, 28, and 42</strong> after birth.</p>
          <p style={{ marginTop:8 }}>The <strong>ASHA reporting month</strong> runs from the <strong>21st of one month to the 20th of the next</strong>.</p>
          <p style={{ marginTop:8 }}>SL numbers are <strong>auto-sorted by Date of Birth</strong> (oldest = SL #001), matching the physical register convention.</p>
          <div style={{ marginTop:12, padding:"10px 14px", background:"var(--green-light)", borderRadius:8, borderLeft:"3px solid var(--green)", fontSize:12 }}>
            <strong>Version 2.1</strong> — Data stored locally in your browser. Export → JSON Backup to save your data.
          </div>
        </div>
      </div>

      {/* ── Danger zone ── */}
      <div className="settings-card" style={{ borderColor:"var(--red-light)" }}>
        <div className="settings-card-head">
          <span className="settings-card-icon">⚠</span>
          <div>
            <div className="settings-card-title" style={{ color:"var(--red)" }}>Danger Zone</div>
            <div className="settings-card-sub">Irreversible actions</div>
          </div>
        </div>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 0" }}>
          <div>
            <div style={{ fontSize:13, fontWeight:600 }}>Empty Recycle Bin</div>
            <div style={{ fontSize:12, color:"var(--text3)" }}>Permanently delete {stats.binSize} item{stats.binSize!==1?"s":""}</div>
          </div>
          {confirmClear ? (
            <div style={{ display:"flex", gap:8 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setCC(false)}>Cancel</button>
              <button className="btn btn-red btn-sm" onClick={handleEmptyBin}>Confirm</button>
            </div>
          ) : (
            <button className="btn btn-ghost btn-sm" style={{ color:"var(--red)", borderColor:"var(--red-light)" }}
              onClick={() => setCC(true)} disabled={stats.binSize===0}>
              Empty Bin
            </button>
          )}
        </div>
      </div>

    </div>
  );
}
