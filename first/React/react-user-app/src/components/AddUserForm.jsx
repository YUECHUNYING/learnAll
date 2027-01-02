import { useState } from "react";

export default function AddUserForm({ creating, onAddUser }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const trimedName = name.trim();
    const trimedEmail = email.trim();
    if (!trimedName || !trimedEmail || creating) {
      return;
    }

    const user = await onAddUser({
      name: trimedName,
      email: trimedEmail,
    });
    if (user) {
      setName("");
      setEmail("");
    }
  }

  return (
    <section className="sub-panel add-user-form">
      <h3>新增用户</h3>
      <form className="inline-form" onSubmit={handleSubmit}>
        <input
          value={name}
          placeholder="姓名"
          disabled={creating}
          onChange={(event) => setName(event.target.value)}
        />

        <input
          type="email"
          value={email}
          placeholder="邮箱"
          disabled={creating}
          onChange={(event) => setEmail(event.target.value)}
        />
        <button
          type="submit"
          className="btn-primary"
          disabled={creating || !name.trim() || !email.trim()}
        >
          {creating ? "正在新增..." : "新增用户"}
        </button>
      </form>
    </section>
  );
}
