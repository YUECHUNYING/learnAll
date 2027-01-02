import { useState, useEffect, useRef } from "react";
import { apiFetch } from "../lib/api";

const SUGGESTIONS = [
  "用一句话解释什么是 SDP 和 SEMU",
  "什么是碳达峰和碳中和？",
  "企业可以采取哪些减排措施？",
];

export default function AiChatPanel() {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);
  const messagesRef = useRef(null);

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
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "获取历史记录失败");
        }
        console.error("获取历史记录失败:", err);
      }
    }
    loadHistory();
    return () => {
      controller.abort();
    };
  }, []);

  // 新消息或加载状态变化时，自动滚动到底部
  useEffect(() => {
    const el = messagesRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [history, loading]);

  async function handleSubmit(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text) {
      setError("提问内容不能为空");
      return;
    }
    if (loading) return;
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

  function handleKeyDown(event) {
    // Enter 发送，Shift + Enter 换行；中文输入法组合输入时不触发
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing &&
      event.keyCode !== 229
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <section className="panel chat-panel">
      <div className="chat-head">
        <div className="chat-head-avatar" aria-hidden="true">
          AI
        </div>
        <div>
          <h2>碳排放 AI 助手</h2>
          <p className="chat-head-sub">随时提问，解答碳核算与减排相关问题</p>
        </div>
      </div>

      <div className="chat-messages" ref={messagesRef}>
        {history.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty-icon" aria-hidden="true">
              💬
            </div>
            <p>还没有对话记录</p>
            <p className="chat-empty-hint">试试下面的问题，或直接输入你的疑问</p>
          </div>
        ) : (
          history.map((item, index) => (
            <div className="chat-turn" key={index}>
              <div className="chat-row chat-row-user">
                <span className="chat-badge chat-badge-user" aria-hidden="true">
                  我
                </span>
                <div className="chat-bubble chat-bubble-user">{item.question}</div>
              </div>
              <div className="chat-row chat-row-ai">
                <span className="chat-badge chat-badge-ai" aria-hidden="true">
                  AI
                </span>
                <div className="chat-bubble chat-bubble-ai">{item.answer}</div>
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="chat-row chat-row-ai" role="status" aria-label="AI 正在思考">
            <span className="chat-badge chat-badge-ai" aria-hidden="true">
              AI
            </span>
            <div className="chat-bubble chat-bubble-ai chat-typing">
              <span />
              <span />
              <span />
            </div>
          </div>
        )}
      </div>

      {!loading && (
        <div className="chat-suggestions">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="chat-chip"
              onClick={() => setQuestion(suggestion)}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <form className="chat-form" onSubmit={handleSubmit}>
        <textarea
          rows="2"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="例如：用一句话解释什么是 SDP 和 SEMU（Enter 发送，Shift + Enter 换行）"
          maxLength={1000}
          required
        />
        <div className="chat-form-foot">
          <span className="chat-count">{question.length} / 1000</span>
          <button
            type="submit"
            className="btn-primary chat-send"
            disabled={loading || !question.trim()}
          >
            {loading ? "正在思考..." : "发送"}
          </button>
        </div>
      </form>

      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
