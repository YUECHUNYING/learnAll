import {Link} from "react-router"
export default function UserCard({ user }) {
  return (
    <div className="user-card">
      <h3>
        <Link to={`/users/${user.id}`}>{user.name}</Link>
      </h3>
      <p>Email: {user.email}</p>
      <p>Phone: {user.phone}</p>
      <p>公司：{user.company?.name}</p>
      <p>Website: {user.website}</p>
    </div>
  );
}