export default function SearchForm({ userId, loading, onUserIdChange, onSearch }) {
  return (
    <section className="sub-panel search-form">
      <h3>查询单个用户</h3>
      <div className="inline-form">
        <input
          type="number"
          placeholder="请输入用户ID"
          value={userId}
          min={1}
          onChange={(e) => onUserIdChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !loading) {
              onSearch();
            }
          }}
        />
        <button type="button" className="btn-primary" onClick={onSearch} disabled={loading}>
          {loading ? "正在搜索..." : "搜索用户"}
        </button>
      </div>
    </section>
  );
}
