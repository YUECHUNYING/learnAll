export default function SearchForm({ userId,  loading, onUserIdChange, onSearch }) {
  return (
    <section className="search-form">
        <h2>查询单个用户</h2>
        <input
          type="number"
          placeholder="请输入用户ID（1-10）"
          value={userId}
          min={1}
          max={10}
          
          onChange={(e) => onUserIdChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !loading) {
              onSearch();
            }
        }}
        />
        <button onClick={onSearch} disabled={loading}>
          {loading ? "正在搜索..." : "搜索用户"}
        </button>
      </section>
    );
}