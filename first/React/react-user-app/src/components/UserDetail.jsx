import { Link, useParams } from "react-router";
import UserCard from "./UserCard";
import useUser from "../hooks/useUser";

export default function UserDetail() {
  const { userId } = useParams();
  const { user, loading, error, isValid } = useUser(userId);

  if (!isValid) {
    return (
      <section className="panel state-panel">
        <p>用户 ID 无效</p>
        <Link to="/" className="back-link">
          返回首页
        </Link>
      </section>
    );
  }

  if (loading) {
    return <p className="loading-text">正在加载用户详情...</p>;
  }

  if (error) {
    return (
      <section className="panel state-panel">
        <p>请求失败: {error}</p>
        <Link to="/" className="back-link">
          返回首页
        </Link>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="panel state-panel">
        <p>用户不存在</p>
        <Link to="/" className="back-link">
          返回首页
        </Link>
      </section>
    );
  }

  return (
    <section className="panel detail-panel">
      <h2>用户详情</h2>
      <UserCard user={user} />
      <Link to="/" className="back-link">
        ← 返回首页
      </Link>
    </section>
  );
}
