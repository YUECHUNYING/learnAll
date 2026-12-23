import { useState } from "react";
export default function AddUserForm({ creating, onAddUser }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  function handleSubmit(event) {
    event.preventDefault();
    const trimedName = name.trim();
    const trimedEmail = email.trim();
    if (!trimedName || !trimedEmail) {
      return;
    }

    onAddUser({
      name: trimedName,
      email: trimedEmail,
    });
  }

  async function handleAdd() {
    const success = await onAddUser({
      name: name.trim(),
      email: email.trim(),
    });
    if (success) {
      setName("");
      setEmail("");
    }
  }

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
          type="button"
          disabled={creating || !name.trim() || !email.trim()}
          onClick={handleAdd}
        >
          {creating ? "正在新增..." : "新增用户"}
        </button>
      </form>
    </section>
  );
}
