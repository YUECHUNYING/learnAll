export default function StatusMessage({ status }) {
//    条件渲染
    if (!status.message) {
    return null;
  }

  return (
    <p
      className={`status-message ${status.type}`}
      aria-live="polite"
      role={status.type === "error" ? "alert" : "status"}
    >
      {status.type === "error" ? "❌️" : ""}
      {status.message}
    </p>
  );
}
