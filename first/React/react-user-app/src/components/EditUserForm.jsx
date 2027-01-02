import { useState } from "react";

export default function EditUserForm({ user, saving, onSave, onCancle }) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || "");

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving || !name.trim() || !email.trim()) return;
    const success = await onSave(user.id, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
    });
    if (success) onCancle();
  }

  return (
    <form className="panel edit-panel" onSubmit={handleSubmit}>
      <h2>编辑用户</h2>
      <div className="edit-fields">
        <label className="field">
          <span>姓名</span>
          <input
            value={name}
            placeholder="姓名"
            disabled={saving}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="field">
          <span>邮箱</span>
          <input
            type="email"
            value={email}
            placeholder="邮箱"
            disabled={saving}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="field">
          <span>电话</span>
          <input
            type="tel"
            value={phone}
            placeholder="电话"
            disabled={saving}
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>
      </div>

      <div className="edit-actions">
        <button type="submit" className="btn-primary" disabled={saving || !name.trim() || !email.trim()}>
          {saving ? "正在修改..." : "修改"}
        </button>
        <button type="button" onClick={onCancle} disabled={saving}>
          取消
        </button>
      </div>
    </form>
  );
}
