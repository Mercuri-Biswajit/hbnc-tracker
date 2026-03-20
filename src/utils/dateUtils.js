// Add N calendar days to a date, return new Date
export function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

// Date → "YYYY-MM-DD"
export function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// "YYYY-MM-DD" → "DD Mon YYYY"
export function fmtDisplay(ymd) {
  if (!ymd) return null;
  const [y, m, d] = ymd.split("-").map(Number);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${String(d).padStart(2,"0")} ${months[m-1]} ${y}`;
}

// Calculate all 7 schedule dates from DOB string
export function calcSchedule(dobStr) {
  const dob = new Date(dobStr + "T00:00:00");
  return {
    day1:  toYMD(addDays(dob, 1)),
    day3:  toYMD(addDays(dob, 3)),
    day7:  toYMD(addDays(dob, 7)),
    day14: toYMD(addDays(dob, 14)),
    day21: toYMD(addDays(dob, 21)),
    day28: toYMD(addDays(dob, 28)),
    day42: toYMD(addDays(dob, 42)),
  };
}

// Today's YYYY-MM-DD
export function todayYMD() {
  return toYMD(new Date());
}

// Is ymd today?
export function isToday(ymd) {
  return ymd === todayYMD();
}

// Is ymd strictly before today?
export function isOverdue(ymd) {
  if (!ymd) return false;
  return ymd < todayYMD();
}

/**
 * ASHA month: 21st prev → 20th curr  (when today ≤ 20)
 *             21st curr → 20th next  (when today ≥ 21)
 * Returns { start: Date, end: Date }
 */
export function getAshaRange(today = new Date()) {
  const d = today.getDate(), m = today.getMonth(), y = today.getFullYear();
  if (d <= 20) {
    const pm = m === 0 ? 11 : m - 1;
    const py = m === 0 ? y - 1 : y;
    return { start: new Date(py, pm, 21), end: new Date(y, m, 20) };
  } else {
    const nm = m === 11 ? 0 : m + 1;
    const ny = m === 11 ? y + 1 : y;
    return { start: new Date(y, m, 21), end: new Date(ny, nm, 20) };
  }
}

// True if ymd ∈ [start, end] inclusive
export function inRange(ymd, start, end) {
  if (!ymd) return false;
  const d = new Date(ymd + "T00:00:00");
  return d >= start && d <= end;
}

// Format Date → "21 Mar – 20 Apr 2025"
export function fmtRange(start, end) {
  const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${start.getDate()} ${M[start.getMonth()]} – ${end.getDate()} ${M[end.getMonth()]} ${end.getFullYear()}`;
}

// ── Age group helpers ────────────────────────────────────────────────────────

/**
 * Returns age group key from DOB string "YYYY-MM-DD"
 *   "u1m"   → under 1 month  (0–29 days)
 *   "1m1y"  → 1 month to 1 year (30–364 days)
 *   "1y2y"  → 1 year to 2 years (365–729 days)
 *   "2y5y"  → 2 years to 5 years (730–1824 days)
 *   "over5" → 5 years and above
 */
export function getAgeGroup(dob) {
  if (!dob) return null;
  const today = new Date();
  const birth = new Date(dob + "T00:00:00");
  const days  = Math.floor((today - birth) / 86400000);
  if (days <  30)   return "u1m";
  if (days < 365)   return "1m1y";
  if (days < 730)   return "1y2y";
  if (days < 1825)  return "2y5y";
  return "over5";
}

export const AGE_GROUP_META = {
  u1m:   { label: "< 1 Month",      labelBn: "১ মাসের নিচে",   color: "var(--blue)",   bg: "var(--blue-light)"   },
  "1m1y":{ label: "1M – 1 Year",    labelBn: "১ মাস – ১ বছর",  color: "var(--teal)",   bg: "var(--teal-light)"   },
  "1y2y":{ label: "1 – 2 Years",    labelBn: "১ – ২ বছর",      color: "var(--purple)", bg: "var(--purple-light)" },
  "2y5y":{ label: "2 – 5 Years",    labelBn: "২ – ৫ বছর",      color: "var(--amber)",  bg: "var(--amber-light)"  },
  over5: { label: "5+ Years",        labelBn: "৫+ বছর",          color: "var(--text3)",  bg: "var(--bg)"           },
};

/**
 * Human-readable age string from DOB
 * e.g. "12 days", "3 months 5 days", "1 year 4 months"
 */
export function calcAge(dob) {
  if (!dob) return "—";
  const today = new Date();
  const birth = new Date(dob + "T00:00:00");
  const days  = Math.floor((today - birth) / 86400000);
  if (days === 0)  return "Today";
  if (days < 30)   return `${days}d`;
  const months = Math.floor(days / 30.44);
  if (months < 12) return `${months}m`;
  const years  = Math.floor(months / 12);
  const remM   = months % 12;
  return remM > 0 ? `${years}y ${remM}m` : `${years}y`;
}

/**
 * Reorder records by DOB (oldest first = smallest DOB string),
 * then reassign slno 1,2,3… in that order.
 * Returns a NEW array — does not mutate.
 */
export function reorderByDOB(records) {
  const sorted = [...records].sort((a, b) => {
    // Primary: DOB ascending (oldest born first = smallest date)
    if (a.dob < b.dob) return -1;
    if (a.dob > b.dob) return  1;
    // Secondary: original slno for stable sort
    return a.slno - b.slno;
  });
  return sorted.map((r, i) => ({ ...r, slno: i + 1 }));
}
