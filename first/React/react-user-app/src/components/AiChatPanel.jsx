import { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
export default function AiChatPanel() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadHistory() {
      try {
        const response = await apiFetch("/ai/history", {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "获取历史记录失败");
        }
        setHistory(Array.isArray(data) ? data : []);

      }catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "获取历史记录失败");
        }
        console.error("获取历史记录失败:", err);
      }
    }
    loadHistory();
    return () => {
      controller.abort();
    }
  }, []);


  async function handleSubmit(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text) {
      setError("提问内容不能为空");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch("/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message: text }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "AI请求失败");
      }
      setHistory((current) => [...current, { question: text, answer: data.reply }]);
      setQuestion("");
    } catch (err) {
        setError(err.message || "请求失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section>
      <h2>碳排放AI助手</h2>
      <form onSubmit={handleSubmit}>
        <label>
          提问：
          <textarea
            rows="3"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="例如：用一句话解释什么是 SDP 和 SEMU"
            maxLength="1000"
            required
          ></textarea>
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "正在思考..." : "发送"}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div>
        {history.length === 0 ? (
          <p>还没有对话记录</p>
        ) : (
          history.map((item, index) => (
            <div key={index}>
              <p>
                <strong>你：</strong>
                {item.question}
              </p>
              <p>
                <strong>AI：</strong>
                {item.answer}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
