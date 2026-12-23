import { useState } from "react";
export default function AddUserForm({ creating, onAddUser }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  async function handleSubmit(event) {
    console.log(111,"新增")
    event.preventDefault();
    const trimedName = name.trim();
    const trimedEmail = email.trim();
    if (!trimedName || !trimedEmail || creating) {
      return;
    }

    // onAddUser({
    //   name: trimedName,
    //   email: trimedEmail,
    // });
    const user = await onAddUser({
      name: name.trim(),
      email: email.trim(),
    });
    if (user) {
      setName("");
      setEmail("");
    }
  }

  //   async function handleAdd() {
  //     const success = await onAddUser({
  //       name: name.trim(),
  //       email: email.trim(),
  //     });
  //     if (success) {
  //       setName("");
  //       setEmail("");
  //     }
  //   }

  return (
    <section>
      <form onSubmit={handleSubmit}>
        <input
          value={name}
          placeholder="姓名"
          disabled={creating}
          onChange={(event) => setName(event.target.value)}
        />

        <input
          value={email}
          placeholder="邮箱"
          disabled={creating}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button
          type="submit"
          disabled={creating || !name.trim() || !email.trim()}
        >
          {creating ? "正在新增..." : "新增用户"}
        </button>
        {/*   onClick={handleAdd} */}
      </form>
    </section>
  );
}
