export default function ConfirmDialog({ title, message, onConfirm, onClose }) {
  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="dialog">
        <div className="dialog-head">
          <span className="dialog-title">{title}</span>
          <button className="dialog-close" onClick={onClose}>✕</button>
        </div>
        <div className="dialog-body">{message}</div>
        <div className="dialog-foot">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn btn-red btn-sm" onClick={onConfirm}>Confirm Delete</button>
        </div>
      </div>
    </div>
  );
}
