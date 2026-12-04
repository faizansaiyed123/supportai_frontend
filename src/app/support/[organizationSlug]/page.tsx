"use client";

import { use, useEffect, useRef, useState } from "react";
import { ArrowUp, Headset, LockKeyhole } from "lucide-react";

import { ApiError } from "@/lib/api/client";
import { publicSupportApi } from "@/lib/api/publicSupport";
import type {
  PublicConversationSnapshot,
  PublicSupportStartResponse,
} from "@/types/api";

interface StoredThread {
  conversationId: string;
  accessToken: string;
}

export default function CustomerSupportPage({
  params,
}: {
  params: Promise<{ organizationSlug: string }>;
}) {
  const { organizationSlug } = use(params);
  const storageKey = `supportai:public-thread:v1:${organizationSlug}`;
  const [snapshot, setSnapshot] =
    useState<PublicConversationSnapshot | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(true);
  const [starting, setStarting] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [reply, setReply] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeConversationId = snapshot?.conversation_id;
  const activeConversationStatus = snapshot?.status;

  useEffect(() => {
    let cancelled = false;

    const restoreThread = async () => {
      try {
        const stored = window.sessionStorage.getItem(storageKey);
        if (!stored) return;

        const thread = JSON.parse(stored) as StoredThread;
        if (!thread.conversationId || !thread.accessToken) {
          window.sessionStorage.removeItem(storageKey);
          return;
        }

        const data = await publicSupportApi.get(
          thread.conversationId,
          thread.accessToken,
        );
        if (!cancelled) {
          setAccessToken(thread.accessToken);
          setSnapshot(data);
        }
      } catch {
        if (!cancelled) {
          window.sessionStorage.removeItem(storageKey);
          setError(
            "We couldn't reopen this support conversation. Start a new request below.",
          );
        }
      } finally {
        if (!cancelled) setRestoring(false);
      }
    };

    void restoreThread();
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  useEffect(() => {
    if (
      !activeConversationId ||
      !accessToken ||
      activeConversationStatus === "resolved" ||
      activeConversationStatus === "closed"
    ) {
      return;
    }

    let cancelled = false;
    let inFlight = false;

    const refreshThread = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        const updated = await publicSupportApi.get(
          activeConversationId,
          accessToken,
        );
        if (!cancelled) setSnapshot(updated);
      } catch {
        // A temporary refresh failure should not erase the saved thread token.
      } finally {
        inFlight = false;
      }
    };

    const intervalId = window.setInterval(() => {
      void refreshThread();
    }, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [activeConversationId, activeConversationStatus, accessToken]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [snapshot?.messages.length, sending]);

  const saveThread = (data: PublicSupportStartResponse) => {
    const nextSnapshot: PublicConversationSnapshot = {
      conversation_id: data.conversation_id,
      status: data.status,
      ticket_id: data.ticket_id,
      messages: data.messages,
    };

    window.sessionStorage.setItem(
      storageKey,
      JSON.stringify({
        conversationId: data.conversation_id,
        accessToken: data.customer_access_token,
      } satisfies StoredThread),
    );
    setAccessToken(data.customer_access_token);
    setSnapshot(nextSnapshot);
  };

  const handleStart = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !initialMessage.trim()) return;

    setStarting(true);
    setError(null);
    try {
      const data = await publicSupportApi.start(organizationSlug, {
        name: name.trim(),
        email: email.trim(),
        message: initialMessage.trim(),
      });
      saveThread(data);
      setInitialMessage("");
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.detail
          : "We couldn't send your request. Please try again.",
      );
    } finally {
      setStarting(false);
    }
  };

  const handleStartNewRequest = () => {
    window.sessionStorage.removeItem(storageKey);
    setSnapshot(null);
    setAccessToken(null);
    setReply("");
    setInitialMessage("");
    setError(null);
  };

  const handleReply = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = reply.trim();
    if (!message || !snapshot || !accessToken) return;

    setSending(true);
    setError(null);
    try {
      const updated = await publicSupportApi.send(
        snapshot.conversation_id,
        accessToken,
        { message },
      );
      setSnapshot(updated);
      setReply("");
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.detail
          : "We couldn't send your message. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  const isFinished =
    snapshot && ["resolved", "closed"].includes(snapshot.status);
  const organizationName = organizationSlug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-2xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <header className="border-b border-neutral-200 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-brand-50 p-2.5">
              <Headset className="h-5 w-5 text-brand-700" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                Customer support
              </p>
              <h1 className="text-lg font-semibold text-neutral-900">
                {organizationName}
              </h1>
            </div>
          </div>
        </header>

        {restoring ? (
          <div className="flex flex-1 items-center justify-center p-8 text-sm text-neutral-500">
            Reopening your conversation…
          </div>
        ) : !snapshot ? (
          <form onSubmit={handleStart} className="space-y-5 p-6">
            <div>
              <h2 className="text-xl font-semibold text-neutral-900">
                How can we help?
              </h2>
              <p className="mt-1 text-sm text-neutral-500">
                Tell us what&apos;s happening. Our assistant checks the support
                knowledge and brings in a person when needed.
              </p>
            </div>

            <label className="block space-y-1.5 text-sm font-medium text-neutral-700">
              Your name
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                maxLength={255}
                className="h-11 w-full rounded-md border border-neutral-300 px-3 font-normal focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </label>

            <label className="block space-y-1.5 text-sm font-medium text-neutral-700">
              Email address
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                maxLength={255}
                className="h-11 w-full rounded-md border border-neutral-300 px-3 font-normal focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </label>

            <label className="block space-y-1.5 text-sm font-medium text-neutral-700">
              How can we help?
              <textarea
                required
                value={initialMessage}
                onChange={(event) => setInitialMessage(event.target.value)}
                maxLength={5000}
                rows={5}
                className="w-full resize-y rounded-md border border-neutral-300 p-3 font-normal focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </label>

            {error && (
              <p role="alert" className="text-sm text-danger-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={
                starting ||
                !name.trim() ||
                !email.trim() ||
                !initialMessage.trim()
              }
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-4 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {starting ? "Sending…" : "Start support conversation"}
              {!starting && (
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-400">
              <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
              Your conversation is private to this support link.
            </p>
          </form>
        ) : (
          <>
            <div className="flex items-center justify-between border-b border-neutral-100 px-6 py-3">
              <div>
                <p className="text-sm font-medium text-neutral-900">
                  Your support conversation
                </p>
                <p className="text-xs text-neutral-500">
                  Reference {snapshot.conversation_id.slice(0, 8)}
                </p>
              </div>
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-medium capitalize text-neutral-700">
                {snapshot.status.replace("_", " ")}
              </span>
            </div>

            <section
              aria-live="polite"
              className="flex-1 space-y-4 overflow-y-auto bg-neutral-50 p-5"
            >
              {snapshot.messages.map((message) => (
                <div
                  key={message.id}
                  className={
                    message.role === "customer"
                      ? "flex flex-col items-end"
                      : "flex flex-col items-start"
                  }
                >
                  <p className="mb-1 px-1 text-xs text-neutral-500">
                    {message.role === "customer"
                      ? "You"
                      : message.role === "agent"
                        ? "Support agent"
                        : "SupportAI"}
                  </p>
                  <div
                    className={
                      message.role === "customer"
                        ? "max-w-[85%] whitespace-pre-wrap rounded-2xl bg-brand-600 px-4 py-3 text-sm text-white"
                        : "max-w-[85%] whitespace-pre-wrap rounded-2xl border border-neutral-200 bg-white px-4 py-3 text-sm text-neutral-800"
                    }
                  >
                    {message.content}
                  </div>
                  {message.citations.length > 0 && (
                    <p className="mt-1 max-w-[85%] text-xs text-neutral-400">
                      Sources:{" "}
                      {message.citations
                        .map((citation) => citation.heading_path ?? "Help article")
                        .join(", ")}
                    </p>
                  )}
                </div>
              ))}
              <div ref={scrollRef} />
            </section>

            <footer className="border-t border-neutral-200 p-4">
              {error && (
                <p role="alert" className="mb-3 text-sm text-danger-600">
                  {error}
                </p>
              )}
              {isFinished ? (
                <div className="flex flex-col items-center gap-3 py-2">
                  <p className="text-center text-sm text-neutral-500">
                    This conversation is marked {snapshot.status}. Start a new
                    request if you need more help.
                  </p>
                  <button
                    type="button"
                    onClick={handleStartNewRequest}
                    className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                  >
                    Start a new support request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleReply} className="flex items-end gap-2">
                  <textarea
                    aria-label="Your reply"
                    rows={2}
                    maxLength={5000}
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    placeholder={
                      snapshot.status === "open"
                        ? "Send another message…"
                        : "Add information for your support agent…"
                    }
                    className="min-h-11 flex-1 resize-y rounded-md border border-neutral-300 p-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || !reply.trim()}
                    aria-label="Send message"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-60"
                  >
                    <ArrowUp className="h-5 w-5" aria-hidden="true" />
                  </button>
                </form>
              )}
            </footer>
          </>
        )}
      </div>
    </main>
  );
}
