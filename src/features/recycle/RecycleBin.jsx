import { useState } from "react";
import { fmtDisplay } from "../../utils/dateUtils";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { useToast } from "../../contexts/ToastContext";

export default function RecycleBin({ recycleBin, restoreRecord, permanentDelete, emptyRecycleBin }) {
  const { showToast } = useToast();
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [confirmPerm,  setConfirmPerm]  = useState(null); // slno

  const sorted = [...recycleBin].sort((a, b) =>
    new Date(b._deletedAt) - new Date(a._deletedAt)
  );

  const handleRestore = (slno, name) => {
    restoreRecord(slno);
    showToast(`✓ "${name}" restored`);
  };

  const handlePerm = (slno) => {
    permanentDelete(slno);
    setConfirmPerm(null);
    showToast("Record permanently deleted", "error");
  };

  const handleEmpty = () => {
    emptyRecycleBin();
    setConfirmEmpty(false);
    showToast("Recycle bin emptied", "error");
  };

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
        <div className="section-label" style={{ marginBottom:0 }}>
          Deleted Records — {sorted.length} item{sorted.length !== 1 ? "s" : ""}
        </div>
        {sorted.length > 0 && (
          <button className="btn btn-ghost btn-sm" style={{ color:"var(--red)", borderColor:"var(--red-light)" }}
            onClick={() => setConfirmEmpty(true)}>
            🗑 Empty All
          </button>
        )}
      </div>

      <div className="table-card">
        {sorted.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">🗑</div>
            <div className="empty-title">Recycle bin is empty</div>
            <div className="empty-sub">Deleted records will appear here and can be restored.</div>
          </div>
        ) : (
          <>
            <div className="table-scroll" style={{ maxHeight:"calc(100dvh - 220px)" }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Child's Name</th>
                    <th>Parent / Guardian</th>
                    <th className="center">Gender</th>
                    <th>DOB</th>
                    <th>Original SL</th>
                    <th>Deleted On</th>
                    <th className="center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map(r => (
                    <tr key={`${r.slno}-${r._deletedAt}`}>
                      <td style={{ fontWeight:600 }}>{r.childName}</td>
                      <td>{r.parentName}</td>
                      <td className="center">
                        <span className={r.gender === "Male" ? "gender-m" : "gender-f"}>
                          {r.gender === "Male" ? "♂ M" : "♀ F"}
                        </span>
                      </td>
                      <td style={{ fontFamily:"var(--mono)", fontSize:12 }}>{fmtDisplay(r.dob)}</td>
                      <td style={{ fontFamily:"var(--mono)", color:"var(--text3)", fontSize:12 }}>
                        {String(r.slno).padStart(3,"0")}
                      </td>
                      <td style={{ fontSize:12, color:"var(--text2)" }}>
                        {new Date(r._deletedAt).toLocaleString("en-IN", {
                          day:"2-digit", month:"short", year:"numeric",
                          hour:"2-digit", minute:"2-digit"
                        })}
                      </td>
                      <td className="center">
                        <div className="action-cell">
                          <button className="icon-btn" onClick={() => handleRestore(r.slno, r.childName)} title="Restore">↺</button>
                          <button className="icon-btn del" onClick={() => setConfirmPerm(r.slno)} title="Delete permanently">✕</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              <span><strong>{sorted.length}</strong> deleted record{sorted.length !== 1 ? "s" : ""}</span>
              <span style={{ fontSize:11, color:"var(--text3)" }}>Records can be restored anytime</span>
            </div>
          </>
        )}
      </div>

      {confirmEmpty && (
        <ConfirmDialog
          title="Empty Recycle Bin?"
          message={`This will permanently delete all ${sorted.length} records. This cannot be undone.`}
          onConfirm={handleEmpty}
          onClose={() => setConfirmEmpty(false)}
        />
      )}
      {confirmPerm !== null && (
        <ConfirmDialog
          title="Delete Permanently?"
          message="This record will be gone forever and cannot be recovered."
          onConfirm={() => handlePerm(confirmPerm)}
          onClose={() => setConfirmPerm(null)}
        />
      )}
    </div>
  );
}
