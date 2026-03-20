import { useState } from "react";
import { calcSchedule, todayYMD } from "../../utils/dateUtils";
import { useToast } from "../../contexts/ToastContext";

const EMPTY_ROW = { childName: "", parentName: "", gender: "Male", dob: "" };

function makeRows(n) {
  return Array.from({ length: n }, () => ({ ...EMPTY_ROW, _id: Math.random() }));
}

export default function BulkImport({ onImport, onClose, existingRecords }) {
  const { showToast } = useToast();
  const [rows, setRows]       = useState(makeRows(5));
  const [errors, setErrors]   = useState({});
  const [preview, setPreview] = useState(false);

  const set = (idx, key, val) => {
    setRows(prev => prev.map((r, i) => i === idx ? { ...r, [key]: val } : r));
    setErrors(prev => { const e = { ...prev }; delete e[`${idx}-${key}`]; return e; });
  };

  const addRows = (n) => setRows(prev => [...prev, ...makeRows(n)]);
  const removeRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx));
  const clearRow  = (idx) => setRows(prev => prev.map((r, i) => i === idx ? { ...EMPTY_ROW, _id: r._id } : r));

  // Paste handler — paste from spreadsheet: name\tparent\tgender\tdob per row
  const handlePaste = (e, rowIdx, field) => {
    const text = e.clipboardData.getData("text");
    const lines = text.trim().split("\n");
    if (lines.length <= 1) return; // normal paste
    e.preventDefault();
    const newRows = [...rows];
    lines.forEach((line, i) => {
      const cols = line.split("\t");
      const targetIdx = rowIdx + i;
      if (targetIdx >= newRows.length) newRows.push({ ...EMPTY_ROW, _id: Math.random() });
      newRows[targetIdx] = {
        ...newRows[targetIdx],
        childName:  cols[0]?.trim() || newRows[targetIdx].childName,
        parentName: cols[1]?.trim() || newRows[targetIdx].parentName,
        gender:     cols[2]?.trim() === "Female" ? "Female" : cols[2]?.trim() === "F" ? "Female" : newRows[targetIdx].gender,
        dob:        cols[3]?.trim() || newRows[targetIdx].dob,
      };
    });
    setRows(newRows);
    showToast(`✓ Pasted ${lines.length} rows from clipboard`);
  };

  const filledRows = rows.filter(r => r.childName.trim() && r.dob);

  const validate = () => {
    const errs = {};
    const today = todayYMD();
    const existingKeys = new Set(existingRecords.map(r => `${r.childName.toLowerCase()}|${r.dob}`));
    let ok = true;
    rows.forEach((r, i) => {
      if (!r.childName.trim() && !r.dob) return; // blank row — skip
      if (!r.childName.trim()) { errs[`${i}-childName`] = "Required"; ok = false; }
      if (!r.parentName.trim()) { errs[`${i}-parentName`] = "Required"; ok = false; }
      if (!r.dob) { errs[`${i}-dob`] = "Required"; ok = false; }
      if (r.dob && r.dob > today) { errs[`${i}-dob`] = "Future date"; ok = false; }
      if (r.childName && r.dob && existingKeys.has(`${r.childName.trim().toLowerCase()}|${r.dob}`)) {
        errs[`${i}-childName`] = "Duplicate — already exists"; ok = false;
      }
    });
    setErrors(errs);
    return ok;
  };

  const handlePreview = () => {
    if (filledRows.length === 0) { showToast("Add at least one record", "error"); return; }
    if (validate()) setPreview(true);
  };

  const handleImport = () => {
    const toImport = filledRows.map(r => ({
      childName:     r.childName.trim(),
      parentName:    r.parentName.trim(),
      gender:        r.gender,
      dob:           r.dob,
      scheduleDates: calcSchedule(r.dob),
      visits:        {},
      notes:         "",
    }));
    onImport(toImport);
    showToast(`✓ Imported ${toImport.length} records`);
    onClose();
  };

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bulk-modal">
        <div className="dialog-head">
          <div>
            <span className="dialog-title">Bulk Entry — Add Multiple Babies</span>
            <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>
              Fill the table · or paste rows copied from Excel/spreadsheet
            </div>
          </div>
          <button className="dialog-close" onClick={onClose}>✕</button>
        </div>

        <div className="bulk-body">
          {!preview ? (
            <>
              {/* Tip banner */}
              <div className="bulk-tip">
                💡 Tip: Copy rows from any spreadsheet (Name · Parent · Gender · DOB) and paste directly into the first cell of a row.
              </div>

              {/* Table */}
              <div className="bulk-table-wrap">
                <table className="bulk-table">
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}>#</th>
                      <th>Child's Name *</th>
                      <th>Parent / Guardian *</th>
                      <th style={{ width: 110 }}>Gender</th>
                      <th style={{ width: 150 }}>Date of Birth *</th>
                      <th style={{ width: 70 }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={row._id} className={Object.keys(errors).some(k => k.startsWith(`${i}-`)) ? "bulk-row-err" : ""}>
                        <td className="bulk-num">{i + 1}</td>
                        <td>
                          <input
                            className={`bulk-input${errors[`${i}-childName`] ? " err" : ""}`}
                            placeholder="Child's name"
                            value={row.childName}
                            onChange={e => set(i, "childName", e.target.value)}
                            onPaste={e => handlePaste(e, i, "childName")}
                          />
                          {errors[`${i}-childName`] && (
                            <div className="bulk-err-msg">{errors[`${i}-childName`]}</div>
                          )}
                        </td>
                        <td>
                          <input
                            className={`bulk-input${errors[`${i}-parentName`] ? " err" : ""}`}
                            placeholder="Mother / Father"
                            value={row.parentName}
                            onChange={e => set(i, "parentName", e.target.value)}
                          />
                          {errors[`${i}-parentName`] && (
                            <div className="bulk-err-msg">{errors[`${i}-parentName`]}</div>
                          )}
                        </td>
                        <td>
                          <select className="bulk-input" value={row.gender} onChange={e => set(i, "gender", e.target.value)}>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="date"
                            className={`bulk-input${errors[`${i}-dob`] ? " err" : ""}`}
                            value={row.dob}
                            max={todayYMD()}
                            onChange={e => set(i, "dob", e.target.value)}
                          />
                          {errors[`${i}-dob`] && (
                            <div className="bulk-err-msg">{errors[`${i}-dob`]}</div>
                          )}
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 4 }}>
                            <button className="icon-btn" onClick={() => clearRow(i)} title="Clear row">⟲</button>
                            <button className="icon-btn del" onClick={() => removeRow(i)} title="Remove row">✕</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Add more rows */}
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                {[1, 5, 10].map(n => (
                  <button key={n} className="btn btn-ghost btn-sm" onClick={() => addRows(n)}>+ {n} row{n > 1 ? "s" : ""}</button>
                ))}
                <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text3)", alignSelf: "center" }}>
                  {filledRows.length} row{filledRows.length !== 1 ? "s" : ""} ready to import
                </span>
              </div>
            </>
          ) : (
            /* Preview */
            <div>
              <div className="bulk-tip" style={{ background: "var(--green-light)", borderColor: "var(--green)" }}>
                ✓ {filledRows.length} records validated and ready to import. Review below then confirm.
              </div>
              <div className="bulk-table-wrap">
                <table className="bulk-table">
                  <thead>
                    <tr>
                      <th>#</th><th>Child's Name</th><th>Parent</th><th>Gender</th><th>DOB</th><th>Day 1</th><th>Day 42</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filledRows.map((r, i) => {
                      const sched = calcSchedule(r.dob);
                      return (
                        <tr key={i}>
                          <td className="bulk-num">{i + 1}</td>
                          <td style={{ fontWeight: 600 }}>{r.childName}</td>
                          <td>{r.parentName}</td>
                          <td>
                            <span className={r.gender === "Male" ? "gender-m" : "gender-f"}>
                              {r.gender === "Male" ? "♂ M" : "♀ F"}
                            </span>
                          </td>
                          <td style={{ fontFamily: "var(--mono)", fontSize: 12 }}>{r.dob}</td>
                          <td style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--green)" }}>{sched.day1}</td>
                          <td style={{ fontFamily: "var(--mono)", fontSize: 12, color: "var(--teal)" }}>{sched.day42}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="dialog-foot">
          {preview ? (
            <>
              <button className="btn btn-ghost btn-sm" onClick={() => setPreview(false)}>← Back to Edit</button>
              <button className="btn btn-green btn-sm" onClick={handleImport}>
                ✓ Import {filledRows.length} Records
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
              <button className="btn btn-green btn-sm" onClick={handlePreview} disabled={filledRows.length === 0}>
                Preview → ({filledRows.length} records)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
