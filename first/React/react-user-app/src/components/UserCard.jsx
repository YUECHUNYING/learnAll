import { Link } from "react-router";

export default function UserCard({ user, deleting, onDelete, onEdit }) {
  async function handleDelete() {
    const confirmed = window.confirm(`确定删除用户“${user.name}”吗？`);

    if (!confirmed) return;

    await onDelete(user.id);
  }

  const initial = user.name?.trim()?.charAt(0)?.toUpperCase() || "?";
  const hasActions = Boolean(onDelete || onEdit);

  return (
    <div className="user-card">
      <div className="user-card-head">
        <div className="user-card-avatar" aria-hidden="true">
          {initial}
        </div>
        <div className="user-card-title">
          <h3>
            <Link to={`/users/${user.id}`}>{user.name}</Link>
          </h3>
          <p className="user-card-company">{user.company?.name || "未填写公司"}</p>
        </div>
      </div>

      <dl className="user-card-meta">
        <div>
          <dt>邮箱</dt>
          <dd>{user.email || "—"}</dd>
        </div>
        <div>
          <dt>电话</dt>
          <dd>{user.phone || "—"}</dd>
        </div>
        <div>
          <dt>网站</dt>
          <dd>{user.website || "—"}</dd>
        </div>
      </dl>

      {hasActions && (
        <div className="user-card-actions">
          {onEdit && (
            <button type="button" onClick={onEdit} disabled={deleting}>
              编辑
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              className="btn-danger"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? "正在删除..." : "删除用户"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
