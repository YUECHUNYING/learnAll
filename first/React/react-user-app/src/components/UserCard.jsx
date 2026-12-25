import { Link } from "react-router";
export default function UserCard({ user, deleting, onDelete,onEdit }) {
  async function handleDelete() {
    const confirmed = window.confirm(`确定删除用户“${user.name}”吗？`);

    if (!confirmed) return;

    await onDelete(user.id);
  }
  return (
    <div className="user-card">
      <h3>
        <Link to={`/users/${user.id}`}>{user.name}</Link>
      </h3>
      <p>Email: {user.email}</p>
      <p>Phone: {user.phone}</p>
      <p>公司：{user.company?.name}</p>
      <p>Website: {user.website}</p>

      <button type="button" onClick={handleDelete} disabled={deleting}>
        {deleting ? "正在删除..." : "删除用户"}
      </button>
      <button type="button" onClick={onEdit} disabled={deleting}>
        编辑
      </button>
    </div>
  );
}
