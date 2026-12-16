
import { useEffect, useRef, useState } from "react";
import { supabase } from "./lib/supabase";
import { getOrCreateAnonymousUser } from "./lib/auth";
import {
  createConversation,
  saveMessage,
  getConversations,
  getConversationMessages,
  deleteConversation,
} from "./services/chatService";

type Message = {
  role: "user" | "assistant";
  content: string;
};

type Conversation = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

const welcomeMessage: Message = {
  role: "assistant",
  content:
    "Hello! 👋 Welcome to AI Customer Support. How can I help you today?",
};

const suggestions = [
  {
    icon: "📦",
    title: "Track my order",
    description: "Find out where my package is",
    question: "How can I track my order?",
  },
  {
    icon: "🚚",
    title: "Delivery information",
    description: "Learn about shipping times",
    question: "How long does standard delivery take?",
  },
  {
    icon: "↩️",
    title: "Returns & refunds",
    description: "Get help with a return",
    question: "How can I cancel my order?",
  },
  {
    icon: "🔐",
    title: "Account assistance",
    description: "Get help with your account",
    question: "How can I reset my password?",
  },
];

function App() {
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<Message[]>([
    welcomeMessage,
  ]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [openingConversation, setOpeningConversation] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Load conversation history when the app starts
  useEffect(() => {
    async function loadHistory() {
      try {
        const user = await getOrCreateAnonymousUser();
        const data = await getConversations(user.id);
        setConversations(data as Conversation[]);
      } catch (error) {
        console.error("Unable to load conversation history:", error);
      } finally {
        setHistoryLoading(false);
      }
    }

    loadHistory();
  }, []);

  // Automatically scroll to the latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading, openingConversation]);

  // Open an existing conversation
  async function openConversation(id: string) {
    if (loading || openingConversation || deleting) return;

    setOpeningConversation(true);

    try {
      const user = await getOrCreateAnonymousUser();
      const data = await getConversationMessages(id, user.id);

      setConversationId(id);
      setMessages(
        data.map((item) => ({
          role: item.role as "user" | "assistant",
          content: item.content,
        }))
      );
      setMessage("");
    } catch (error) {
      console.error("Unable to open conversation:", error);
      alert("Unable to load this conversation. Please try again.");
    } finally {
      setOpeningConversation(false);
    }
  }

  // Start a new conversation
  function startNewChat() {
    if (loading || openingConversation || deleting) return;

    setMessages([welcomeMessage]);
    setMessage("");
    setConversationId(null);
  }

  // Delete a conversation
  async function handleDeleteConversation() {
    if (!deleteTarget || deleting) return;

    setDeleting(true);

    try {
      const user = await getOrCreateAnonymousUser();

      await deleteConversation(deleteTarget, user.id);

      const updatedConversations = await getConversations(user.id);
      setConversations(updatedConversations as Conversation[]);

      if (conversationId === deleteTarget) {
        setConversationId(null);
        setMessages([welcomeMessage]);
        setMessage("");
      }

      setDeleteTarget(null);
    } catch (error) {
      console.error("Unable to delete conversation:", error);
      alert("Unable to delete this conversation. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  // Send a message to the AI
  async function sendMessage(text?: string) {
    const userMessage = (text ?? message).trim();

    if (!userMessage || loading || openingConversation || deleting) return;

    setMessages((previous) => [
      ...previous,
      { role: "user", content: userMessage },
    ]);

    setMessage("");
    setLoading(true);

    try {
      const user = await getOrCreateAnonymousUser();

      let activeConversationId = conversationId;

      if (!activeConversationId) {
        const conversation = await createConversation(
          user.id,
          userMessage.slice(0, 60)
        );

        activeConversationId = conversation.id;
        setConversationId(conversation.id);

        const updatedConversations = await getConversations(user.id);
        setConversations(updatedConversations as Conversation[]);
      }

      if (!activeConversationId) {
        throw new Error("Unable to create or find conversation.");
      }

      await saveMessage(
        activeConversationId,
        user.id,
        "user",
        userMessage
      );

      const { data, error } = await supabase.functions.invoke("chat", {
        body: {
          message: userMessage,
          conversationId: activeConversationId,
        },
      });

      if (error) throw error;

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: data.answer,
        },
      ]);
    } catch (error) {
      console.error("Chat error:", error);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  const isWelcomeScreen = messages.length === 1;

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-800 md:flex">
      {/* SIDEBAR */}
      <aside className="flex w-full flex-col bg-[#111827] text-white md:fixed md:inset-y-0 md:left-0 md:w-[270px]">
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 text-xl shadow-lg shadow-blue-500/20">
            ✦
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-tight">
              SupportAI
            </h1>
            <p className="text-xs text-slate-400">
              Customer assistance
            </p>
          </div>
        </div>

        <div className="p-5">
          <button
            onClick={startNewChat}
            disabled={loading || openingConversation || deleting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-3 text-sm font-semibold shadow-lg shadow-blue-900/30 transition hover:brightness-110 disabled:opacity-50"
          >
            <span className="text-lg">＋</span>
            New conversation
          </button>
        </div>

        <div className="px-5 pt-3">
          <p className="text-[11px] font-bold uppercase tracking-[2px] text-slate-500">
            Your conversations
          </p>

          <div className="mt-4 max-h-[300px] space-y-2 overflow-y-auto">
            {historyLoading && (
              <p className="px-3 py-3 text-xs text-slate-400">
                Loading conversations...
              </p>
            )}

            {!historyLoading && conversations.length === 0 && (
              <p className="px-3 py-3 text-xs leading-5 text-slate-500">
                No conversations yet. Start a new chat!
              </p>
            )}

            {conversations.map((item) => (
              <div
                key={item.id}
                className={`flex items-center gap-2 rounded-xl px-2 transition ${
                  conversationId === item.id
                    ? "bg-white/10"
                    : "hover:bg-white/10"
                }`}
              >
                <button
                  onClick={() => openConversation(item.id)}
                  disabled={loading || openingConversation || deleting}
                  className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left text-sm disabled:opacity-50"
                >
                  <span className="shrink-0">💬</span>

                  <span className="min-w-0 flex-1 truncate text-slate-300">
                    {item.title || "New conversation"}
                  </span>

                  {conversationId === item.id && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                  )}
                </button>

                <button
                  onClick={() => setDeleteTarget(item.id)}
                  disabled={loading || openingConversation || deleting}
                  title="Delete conversation"
                  aria-label={`Delete ${item.title || "conversation"}`}
                  className="rounded-lg px-2 py-2 text-slate-400 transition hover:bg-red-500/20 hover:text-red-400 disabled:opacity-50"
                >
                  🗑
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mx-5 mt-6 border-t border-white/10 pt-6">
          <p className="text-[11px] font-bold uppercase tracking-[2px] text-slate-500">
            Need assistance?
          </p>

          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <div className="mb-2 text-xl">💡</div>
            <p className="text-sm font-semibold">
              We're here to help
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Ask our AI assistant about orders, delivery, returns, and account support.
            </p>
          </div>
        </div>

        <div className="mt-auto border-t border-white/10 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600 font-bold">
              U
            </div>
            <div>
              <p className="text-sm font-semibold">Guest user</p>
              <p className="text-xs text-slate-400">
                Anonymous session
              </p>
            </div>
            <span className="ml-auto text-emerald-400">●</span>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex min-h-screen min-w-0 flex-1 flex-col md:ml-[270px]">
        {/* HEADER */}
        <header className="sticky top-0 z-10 flex w-full items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-5 py-4 backdrop-blur-xl md:px-10">
          <div>
            <h2 className="font-bold text-slate-800">
              Customer Support
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Your personal AI support assistant
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs font-semibold text-emerald-700">
              Online
            </span>
          </div>
        </header>

        {/* CHAT AREA */}
        <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-8 md:px-10">
          {openingConversation ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
              Loading conversation...
            </div>
          ) : isWelcomeScreen ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8">
              <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-600 to-violet-600 text-3xl text-white shadow-xl shadow-blue-200">
                ✦
              </div>

              <div className="text-center">
                <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-blue-600">
                  AI powered support
                </p>

                <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-5xl">
                  How can we help
                  <span className="block bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                    you today?
                  </span>
                </h1>

                <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-slate-500 md:text-base">
                  Get instant answers to your questions. Our AI assistant is ready to help you anytime.
                </p>
              </div>

              <div className="mt-10 w-full max-w-2xl">
                <p className="mb-4 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Suggested questions
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {suggestions.map((item) => (
                    <button
                      key={item.title}
                      onClick={() => sendMessage(item.question)}
                      disabled={loading}
                      className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-100 disabled:opacity-50"
                    >
                      <div className="mb-3 text-2xl">
                        {item.icon}
                      </div>

                      <p className="text-sm font-bold text-slate-800 group-hover:text-blue-600">
                        {item.title}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {item.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col gap-6 pb-6">
              {messages.map((item, index) => (
                <div
                  key={index}
                  className={`flex items-end gap-3 ${
                    item.role === "user"
                      ? "justify-end"
                      : "justify-start"
                  }`}
                >
                  {item.role === "assistant" && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md">
                      ✦
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] rounded-2xl px-5 py-4 shadow-sm md:max-w-[75%] ${
                      item.role === "user"
                        ? "rounded-br-sm bg-gradient-to-r from-blue-600 to-violet-600 text-white"
                        : "rounded-bl-sm border border-slate-100 bg-white text-slate-700"
                    }`}
                  >
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider opacity-60">
                      {item.role === "user" ? "You" : "Support Assistant"}
                    </p>

                    <p className="whitespace-pre-wrap text-sm leading-7">
                      {item.content}
                    </p>
                  </div>

                  {item.role === "user" && (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-sm font-bold text-slate-600">
                      U
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-end gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
                    ✦
                  </div>

                  <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-100 bg-white px-5 py-4 shadow-sm">
                    <span className="text-xs text-slate-500">
                      Assistant is thinking
                    </span>

                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:300ms]" />
                    </span>
                  </div>
                </div>
              )}

              {/* AUTOMATIC SCROLL REFERENCE */}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* MESSAGE INPUT */}
          <div className="sticky bottom-0 mt-6 pb-3">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                sendMessage();
              }}
              className="rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/60"
            >
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Ask me anything..."
                rows={2}
                className="w-full resize-none bg-transparent px-4 py-3 text-sm text-slate-700 outline-none placeholder:text-slate-400"
              />

              <div className="flex items-center justify-between border-t border-slate-100 px-2 pt-2">
                <p className="px-2 text-[11px] text-slate-400">
                  Press Enter to send · Shift + Enter for a new line
                </p>

                <button
                  type="submit"
                  disabled={loading || !message.trim() || openingConversation}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-blue-200 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Send
                  <span>➤</span>
                </button>
              </div>
            </form>

            <p className="mt-3 text-center text-[11px] text-slate-400">
              AI can make mistakes. Please verify important information.
            </p>
          </div>
        </section>
      </main>

      {/* DELETE CONFIRMATION DIALOG */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="presentation"
          onClick={() => {
            if (!deleting) setDeleteTarget(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 text-3xl">🗑️</div>

            <h2
              id="delete-dialog-title"
              className="text-lg font-bold text-slate-900"
            >
              Delete conversation?
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Are you sure you want to delete this conversation?
              This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                onClick={handleDeleteConversation}
                disabled={deleting}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
