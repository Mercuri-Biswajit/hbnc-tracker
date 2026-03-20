import { useState, useEffect } from "react";
import { reorderByDOB } from "../utils/dateUtils";

const KEYS = {
  records:    "hbnc_records_v2",
  recycleBin: "hbnc_recycle_v2",
  area:       "hbnc_area_v2",
};

export const DEFAULT_AREA = {
  district:  "Uttar Dinajpur",
  block:     "Raiganj",
  gp:        "Sherpur",
  village:   "Kokra",
  subcenter: "Khoksa SC",
  ashaName:  "Jaba Rani Barman",
  anmName:   "Beauty Roy",
};

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

export function useRecords() {
  const [records,    setRecords]    = useState(() => load(KEYS.records, []));
  const [recycleBin, setRecycleBin] = useState(() => load(KEYS.recycleBin, []));
  const [area,       setAreaState]  = useState(() => load(KEYS.area, DEFAULT_AREA));

  useEffect(() => { save(KEYS.records, records); },       [records]);
  useEffect(() => { save(KEYS.recycleBin, recycleBin); }, [recycleBin]);
  useEffect(() => { save(KEYS.area, area); },             [area]);

  // nextSlno = one past the highest existing slno (before reorder)
  // This is only used for display in the form; actual slno assigned by reorderByDOB
  const nextSlno = records.length ? Math.max(...records.map(r => r.slno)) + 1 : 1;

  /**
   * Add a record, then reorder ALL records by DOB → reassign slno 1,2,3…
   * Newest-born baby goes to the highest SL number.
   * Oldest-born baby is SL #001.
   */
  const addRecord = (rec) => {
    setRecords(prev => {
      const tempSlno = prev.length ? Math.max(...prev.map(r => r.slno)) + 1 : 1;
      const withNew  = [...prev, { ...rec, slno: tempSlno, createdAt: new Date().toISOString() }];
      return reorderByDOB(withNew);
    });
  };

  /** Update a record's fields; re-reorder if DOB changed */
  const updateRecord = (slno, patch) => {
    setRecords(prev => {
      const updated = prev.map(r => r.slno === slno ? { ...r, ...patch } : r);
      // If DOB changed, re-sort; otherwise keep order
      const dobChanged = patch.dob !== undefined;
      return dobChanged ? reorderByDOB(updated) : updated;
    });
  };

  /** Move to recycle bin */
  const deleteRecord = (slno) => {
    setRecords(prev => {
      const rec = prev.find(r => r.slno === slno);
      if (rec) setRecycleBin(b => [...b, { ...rec, _deletedAt: new Date().toISOString() }]);
      const remaining = prev.filter(r => r.slno !== slno);
      // Reorder to close the gap
      return reorderByDOB(remaining);
    });
  };

  /** Restore from recycle bin; insert back and reorder */
  const restoreRecord = (slno) => {
    setRecycleBin(prev => {
      const rec = prev.find(r => r.slno === slno);
      if (rec) {
        const { _deletedAt, ...rest } = rec;
        setRecords(recs => reorderByDOB([...recs, { ...rest, restoredAt: new Date().toISOString() }]));
      }
      return prev.filter(r => r.slno !== slno);
    });
  };

  const permanentDelete = (slno) => setRecycleBin(prev => prev.filter(r => r.slno !== slno));
  const emptyRecycleBin = () => setRecycleBin([]);
  const updateArea = (patch) => setAreaState(prev => ({ ...prev, ...patch }));

  /**
   * Bulk import: skip duplicates (same childName + dob), then reorder all
   */
  const importRecords = (incoming) => {
    setRecords(prev => {
      const existing = new Set(prev.map(r => `${r.childName.toLowerCase()}|${r.dob}`));
      const toAdd    = incoming.filter(r => !existing.has(`${(r.childName||"").toLowerCase()}|${r.dob}`));
      const timestamped = toAdd.map(r => ({ ...r, slno: 0, createdAt: new Date().toISOString() }));
      return reorderByDOB([...prev, ...timestamped]);
    });
  };

  /**
   * Manually trigger reorder (e.g. from Settings)
   */
  const reorderAll = () => {
    setRecords(prev => reorderByDOB(prev));
  };

  return {
    records, recycleBin, area,
    addRecord, updateRecord, deleteRecord,
    restoreRecord, permanentDelete, emptyRecycleBin,
    importRecords, updateArea, reorderAll, nextSlno,
  };
}
