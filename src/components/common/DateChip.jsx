import { fmtDisplay, isToday, isOverdue } from "../../utils/dateUtils";

export default function DateChip({ ymd }) {
  if (!ymd) return <span className="chip chip-empty">—</span>;
  if (isToday(ymd))    return <span className="chip chip-today">{fmtDisplay(ymd)} ●</span>;
  if (isOverdue(ymd))  return <span className="chip chip-overdue">{fmtDisplay(ymd)}</span>;
  return <span className="chip chip-normal">{fmtDisplay(ymd)}</span>;
}
