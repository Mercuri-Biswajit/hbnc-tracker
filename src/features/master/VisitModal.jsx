import { useState } from "react";
import { fmtDisplay, todayYMD, isOverdue, isToday } from "../../utils/dateUtils";
import { useToast } from "../../contexts/ToastContext";

const MILESTONES = [
  { key: "day1",  label: "Day 1",  dayN: 1  },
  { key: "day3",  label: "Day 3",  dayN: 3  },
  { key: "day7",  label: "Day 7",  dayN: 7  },
  { key: "day14", label: "Day 14", dayN: 14 },
  { key: "day21", label: "Day 21", dayN: 21 },
  { key: "day28", label: "Day 28", dayN: 28 },
  { key: "day42", label: "Day 42", dayN: 42 },
];

const NOTE_PRESETS = [
  "Breastfeeding well",
  "Low birth weight",
  "Premature baby",
  "Referred to CHC",
  "Referred to PHC",
  "Immunization given",
  "Mother recovering well",
  "Danger signs observed",
  "Mother absent",
  "Family counselled",
];

function VisitRow({ milestone, scheduledDate, visitData, onUpdate }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    done:       visitData?.done       || false,
    visitDate:  visitData?.visitDate  || scheduledDate || todayYMD(),
    weight:     visitData?.weight     || "",
    notes:      visitData?.notes      || "",
  });

  const isDone    = visitData?.done;
  const today     = todayYMD();
  const scheduled = scheduledDate;
  const over      = scheduled && scheduled < today && !isDone;
  const isNow     = scheduled === today;

  const handleSave = () => {
    onUpdate(milestone.key, { ...form, done: true, savedAt: new Date().toISOString() });
    setOpen(false);
  };

  const handleUndo = () => {
    onUpdate(milestone.key, { done: false, visitDate: "", weight: "", notes: "" });
  };

  const addPreset = (p) => {
    setForm(f => ({ ...f, notes: f.notes ? f.notes + "; " + p : p }));
  };

  return (
    <div className={`visit-row${isDone ? " done" : over ? " overdue" : isNow ? " today" : ""}`}>
      <div className="visit-row-main">
        {/* Status icon */}
        <div className="visit-status-icon">
          {isDone ? "✓" : over ? "⚠" : isNow ? "●" : "○"}
        </div>

        {/* Label + scheduled date */}
        <div className="visit-row-info">
          <div className="visit-label">{milestone.label}</div>
          <div className="visit-sched">
            Scheduled: {fmtDisplay(scheduled) || "—"}
            {isDone && visitData?.visitDate && visitData.visitDate !== scheduled && (
              <span style={{ marginLeft: 8, color: "var(--amber)", fontSize: 11 }}>
                (visited: {fmtDisplay(visitData.visitDate)})
              </span>
            )}
          </div>
        </div>

        {/* Weight badge if done */}
        {isDone && visitData?.weight && (
          <div className="visit-weight-badge">
            ⚖ {visitData.weight} kg
          </div>
        )}

        {/* Notes snippet */}
        {isDone && visitData?.notes && (
          <div className="visit-notes-snip">{visitData.notes}</div>
        )}

        {/* Action button */}
        <div className="visit-row-actions">
          {isDone ? (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => setOpen(v => !v)}>Edit</button>
              <button className="btn btn-ghost btn-sm" style={{ color: "var(--red)" }} onClick={handleUndo}>Undo</button>
            </>
          ) : (
            <button
              className="btn btn-sm"
              style={{ background: over ? "var(--red)" : isNow ? "var(--purple)" : "var(--green)", color: "#fff" }}
              onClick={() => setOpen(v => !v)}
            >
              {open ? "Cancel" : "Mark Done"}
            </button>
          )}
        </div>
      </div>

      {/* Expanded form */}
      {open && (
        <div className="visit-form">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
            <div className="field">
              <label>Actual Visit Date</label>
              <input type="date" value={form.visitDate} max={todayYMD()}
                onChange={e => setForm(f => ({ ...f, visitDate: e.target.value }))} />
            </div>
            <div className="field">
              <label>Baby Weight (kg)</label>
              <input type="number" step="0.01" min="0.5" max="20" placeholder="e.g. 3.2"
                value={form.weight} onChange={e => setForm(f => ({ ...f, weight: e.target.value }))} />
            </div>
            <div className="field" style={{ gridColumn: "1 / -1" }}>
              <label>Notes / Remarks</label>
              <input placeholder="Add notes or click preset below…"
                value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          {/* Preset chips */}
          <div className="preset-chips">
            {NOTE_PRESETS.map(p => (
              <button key={p} className="preset-chip" onClick={() => addPreset(p)}>{p}</button>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button>
            <button className="btn btn-green btn-sm" onClick={handleSave}>✓ Save Visit</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VisitModal({ record, onUpdate, onClose }) {
  const { showToast } = useToast();

  const visits     = record.visits || {};
  const scheduled  = record.scheduleDates || {};
  const doneCount  = Object.values(visits).filter(v => v?.done).length;
  const pct        = Math.round((doneCount / 7) * 100);

  const handleUpdate = (key, data) => {
    const newVisits = { ...visits, [key]: data };
    onUpdate(record.slno, { visits: newVisits });
    if (data.done) showToast(`✓ ${key.replace("day", "Day ")} visit recorded`);
    else            showToast("Visit unmarked", "error");
  };

  const totalWeight = MILESTONES
    .map(m => visits[m.key]?.weight)
    .filter(Boolean)
    .map(Number);

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="visit-modal">
        {/* Header */}
        <div className="visit-modal-head">
          <div>
            <div className="visit-modal-name">{record.childName}</div>
            <div className="visit-modal-meta">
              {record.gender} · DOB: {fmtDisplay(record.dob)} · Parent: {record.parentName}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* Progress ring */}
            <div className="progress-ring-wrap">
              <svg viewBox="0 0 36 36" className="progress-ring">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="var(--border)" strokeWidth="3.8"/>
                <circle cx="18" cy="18" r="15.9" fill="none"
                  stroke={pct === 100 ? "var(--green)" : pct > 50 ? "var(--amber)" : "var(--red)"}
                  strokeWidth="3.8"
                  strokeDasharray={`${pct} ${100 - pct}`}
                  strokeDashoffset="25"
                  strokeLinecap="round"
                />
                <text x="18" y="20.35" textAnchor="middle" fontSize="9" fontWeight="700"
                  fill="var(--text)" fontFamily="var(--mono)">{pct}%</text>
              </svg>
            </div>
            <button className="dialog-close" onClick={onClose}>✕</button>
          </div>
        </div>

        {/* Stats row */}
        <div className="visit-stats-row">
          {[
            { label: "Visits Done",    val: `${doneCount} / 7`,   color: "var(--green)"  },
            { label: "Last Weight",    val: totalWeight.length ? totalWeight[totalWeight.length-1].toFixed(2) + " kg" : "—", color: "var(--teal)" },
            { label: "Birth Weight",   val: visits.day1?.weight ? Number(visits.day1.weight).toFixed(2) + " kg" : "—", color: "var(--blue)" },
            { label: "Completion",     val: pct + "%",            color: pct===100 ? "var(--green)" : "var(--amber)" },
          ].map(({ label, val, color }) => (
            <div className="visit-stat" key={label}>
              <div className="visit-stat-label">{label}</div>
              <div className="visit-stat-val" style={{ color }}>{val}</div>
            </div>
          ))}
        </div>

        {/* Visit rows */}
        <div className="visit-list">
          {MILESTONES.map(m => (
            <VisitRow
              key={m.key}
              milestone={m}
              scheduledDate={scheduled[m.key]}
              visitData={visits[m.key]}
              onUpdate={handleUpdate}
            />
          ))}
        </div>

        {/* Notes summary */}
        {Object.values(visits).some(v => v?.notes) && (
          <div className="visit-notes-summary">
            <div className="visit-notes-summary-title">📝 All Notes</div>
            {MILESTONES.filter(m => visits[m.key]?.notes).map(m => (
              <div key={m.key} style={{ fontSize: 12, color: "var(--text2)", padding: "3px 0", borderBottom: "1px solid var(--border)" }}>
                <strong>{m.label}:</strong> {visits[m.key].notes}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
