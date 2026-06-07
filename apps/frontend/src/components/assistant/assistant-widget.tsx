import { type ChatMessage, ChatRole } from "@incident/shared";
import { type FormEvent, useState } from "react";
import { useChat } from "../../hooks/use-chat";

const SUGGESTIONS = ["How many open criticals?", "Which services are down?", "Give me a summary"];

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const chat = useChat();

  const send = (text: string) => {
    const question = text.trim();
    if (!question || chat.isPending) {
      return;
    }
    const history = messages;
    setMessages([...history, { role: ChatRole.USER, content: question }]);
    setInput("");
    chat.mutate(
      { message: question, history },
      {
        onSuccess: (res) =>
          setMessages((prev) => [...prev, { role: ChatRole.ASSISTANT, content: res.answer }]),
        onError: () =>
          setMessages((prev) => [
            ...prev,
            { role: ChatRole.ASSISTANT, content: "Sorry, I couldn't reach the assistant." },
          ]),
      },
    );
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(input);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 rounded-full bg-primary px-5 py-3 text-sm font-medium text-white shadow-lg transition hover:opacity-90"
      >
        Ask AI
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex h-[28rem] w-80 flex-col rounded-lg border border-border bg-surface shadow-2xl">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <span className="text-sm font-semibold">Incident Assistant</span>
        <button type="button" onClick={() => setOpen(false)} className="text-muted hover:text-text">
          ✕
        </button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-muted">Ask about incidents, services, or counts.</p>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => send(s)}
                className="block w-full rounded border border-border px-3 py-1.5 text-left text-xs text-muted hover:text-text"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={m.role === ChatRole.USER ? "text-right" : "text-left"}>
            <span
              className={`inline-block whitespace-pre-wrap rounded px-3 py-2 ${
                m.role === ChatRole.USER ? "bg-primary/15 text-text" : "bg-elevated text-text"
              }`}
            >
              {m.content}
            </span>
          </div>
        ))}
        {chat.isPending && <div className="text-muted">Thinking…</div>}
      </div>
      <form onSubmit={onSubmit} className="flex gap-2 border-t border-border p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question…"
          className="input flex-1"
        />
        <button type="submit" disabled={chat.isPending} className="btn-primary">
          Send
        </button>
      </form>
    </div>
  );
}
