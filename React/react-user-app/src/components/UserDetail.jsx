// import {Link, useParams} from "react-router";
// import UserCard from "./UserCard";

// export default function UserDetail({ users,loading }) {
//   const { userId } = useParams();
//   const id = Number(userId);
//   if (loading) {
//     return <p>正在加载用户详情...</p>;
//   }
//   if (!Number.isInteger(id) || id < 1 || id > 10) {
//     return (
//         <div>
//           <p>用户 ID 无效</p>
//             <Link to="/">返回首页</Link>
//         </div>
//     )
//   }
//   const user = users.find((user) => user.id === id);

//   if (!user) {
//     return (
//         <div>
//           <p>用户不存在</p>
//             <Link to="/">返回首页</Link>
//         </div>
//     )
//   }
//   return (
//       <div>
//         <h2>用户详情</h2>
//         <UserCard user={user} />
//         <Link to="/">返回首页</Link>
//       </div>
//   );
// }


import { Link, useParams } from "react-router";
import UserCard from "./UserCard";
import useUser from "../hooks/useUser";
export default function UserDetail() {
    const { userId } = useParams();
    const { user, loading, error, isValid } = useUser(userId);
    if(!isValid){
        return (
            <div>
                <p>用户 ID 无效</p>
                <Link to="/">返回首页</Link>
            </div>
        )
    }

    if (loading) {
        return <p>正在加载用户详情...</p>;
    }

    if (error) {
        return (
            <div>
                <p>请求失败: {error}</p>
                <Link to="/">返回首页</Link>
            </div>
        )
    }
    if(!user){
        return (
            <div>
                <p>用户不存在</p>
                <Link to="/">返回首页</Link>
            </div>
        )
    }
    return (
        <div>
            <h2>用户详情</h2>
            <UserCard user={user} />
            <Link to="/">返回首页</Link>
        </div>
    );
}