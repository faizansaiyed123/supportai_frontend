"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpCircle, FileText, MessageSquareText, Send, TriangleAlert } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { roleCan } from "@/lib/auth/permissions";
import {
  useAskQuestion,
  useConversation,
  useConversationMessages,
  useEscalateConversation,
  useReplyToCustomer,
} from "@/lib/hooks/useConversations";
import { useTickets } from "@/lib/hooks/useTickets";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { Alert } from "@/components/ui/Alert";
import { useToast } from "@/components/ui/Toast";
import { ConversationStatusBadge } from "@/components/ui/StatusBadge";
import { formatDateTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { ApiError } from "@/lib/api/client";
import type { MessagePublic } from "@/types/api";

function MessageBubble({ message }: { message: MessagePublic }) {
  const isCustomer = message.role === "customer";
  const roleLabel =
    message.role === "customer" ? "Customer"
      : message.role === "agent" ? "Support agent"
        : message.role === "internal" || message.role === "internal_ai" ? "Internal AI assist"
          : message.role === "system" ? "System" : "SupportAI";

  return (
    <div className={cn("flex flex-col gap-2", isCustomer ? "items-end" : "items-start")}>
      <span className="text-xs text-neutral-400">{roleLabel}</span>
      <div
        className={cn(
          "max-w-2xl whitespace-pre-wrap rounded-lg px-4 py-2.5 text-sm",
          isCustomer ? "bg-brand-600 text-white"
            : (message.role === "internal" || message.role === "internal_ai") ? "border border-amber-200 bg-amber-50 text-neutral-900"
              : "bg-neutral-100 text-neutral-900",
        )}
      >
        {message.content}
      </div>

      {message.citations.length > 0 && (
        <div className="flex max-w-2xl flex-wrap gap-1.5">
          {message.citations.map((citation) => (
            <div
              key={citation.chunk_id}
              title={citation.excerpt}
              className="flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-xs text-neutral-600"
            >
              <FileText className="h-3 w-3" aria-hidden="true" />
              {citation.heading_path ?? "Knowledge source"}
            </div>
          ))}
        </div>
      )}
      <span className="text-xs text-neutral-400">{formatDateTime(message.created_at)}</span>
    </div>
  );
}

export default function ConversationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: conversationId } = use(params);
  const { orgId, role } = useAuth();
  const canRespond = roleCan(role, "conversations:respond");
  const router = useRouter();
  const { showToast } = useToast();

  const conversationQuery = useConversation(orgId!, conversationId);
  const { data, isLoading, isError } = useConversationMessages(orgId!, conversationId);
  const { data: ticketsData } = useTickets(orgId!);
  const askQuestion = useAskQuestion(orgId!, conversationId);
  const replyToCustomer = useReplyToCustomer(orgId!, conversationId);
  const escalate = useEscalateConversation(orgId!, conversationId);
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState("");
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [lastLowConfidence, setLastLowConfidence] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages.length, pendingQuestion]);

  const conversation = conversationQuery.data;
  const linkedTicket = ticketsData?.tickets.find((ticket) => ticket.conversation_id === conversationId);
  const isFinished = conversation && ["resolved", "closed"].includes(conversation.status);
  const canReplyToCustomer = canRespond && !!conversation?.customer_id && !isFinished;

  const handleAsk = async () => {
    const trimmed = question.trim();
    if (!trimmed) return;
    setQuestion("");
    setPendingQuestion(trimmed);
    try {
      const result = await askQuestion.mutateAsync({ question: trimmed });
      setLastLowConfidence(result.low_confidence);
      if (result.escalated && result.ticket_id) {
        showToast("success", "The answer needs human support. A linked ticket was created.");
      }
    } catch (cause) {
      showToast("error", cause instanceof ApiError ? cause.detail : "Couldn't ask SupportAI. Please try again.");
    } finally {
      setPendingQuestion(null);
    }
  };

  const handleReply = async () => {
    const trimmed = reply.trim();
    if (!trimmed) return;
    try {
      await replyToCustomer.mutateAsync({ message: trimmed });
      setReply("");
      showToast("success", "Reply sent to the customer.");
    } catch (cause) {
      showToast("error", cause instanceof ApiError ? cause.detail : "Couldn't send your reply.");
    }
  };

  const handleEscalate = async () => {
    try {
      await escalate.mutateAsync();
      showToast("success", "Conversation escalated and linked to a ticket.");
    } catch (cause) {
      showToast("error", cause instanceof ApiError ? cause.detail : "Couldn't escalate this conversation.");
    }
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={() => router.push("/conversations")}
            aria-label="Back to conversations"
            className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-neutral-900">
              Conversation {conversationId.slice(0, 8)}
            </h1>
            {conversation && <div className="mt-1"><ConversationStatusBadge status={conversation.status} /></div>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {linkedTicket && (
            <Link
              href={`/tickets/${linkedTicket.id}`}
              className="rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Open linked ticket
            </Link>
          )}
          {canRespond && conversation?.customer_id && conversation.status === "open" && (
            <Button variant="secondary" size="sm" onClick={() => void handleEscalate()} isLoading={escalate.isPending}>
              Escalate to human
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto py-4">
        {isLoading || conversationQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="ml-auto h-10 w-2/3" />
            <Skeleton className="h-16 w-3/4" />
          </div>
        ) : isError || conversationQuery.isError ? (
          <Alert tone="danger">Couldn&apos;t load this conversation. It may have been removed or you may not have access.</Alert>
        ) : data?.messages.length === 0 ? (
          <p className="py-12 text-center text-sm text-neutral-500">
            Ask SupportAI privately or send a customer message to begin.
          </p>
        ) : (
          data?.messages.map((message) => <MessageBubble key={message.id} message={message} />)
        )}

        {pendingQuestion && (
          <>
            <div className="flex flex-col items-end gap-2">
              <div className="max-w-lg rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-neutral-800">
                Private AI question: {pendingQuestion}
              </div>
            </div>
            <div className="flex flex-col items-start gap-2">
              <div className="flex items-center gap-2 rounded-lg bg-neutral-100 px-4 py-2.5 text-sm text-neutral-600">
                <span className="inline-flex items-center gap-1" aria-hidden="true">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-600 [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-600 [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-600" />
                </span>
                Searching the knowledge base…
              </div>
            </div>
          </>
        )}

        {lastLowConfidence && (
          <Alert tone="warning">
            <span className="flex items-center gap-1.5">
              <TriangleAlert className="h-4 w-4" aria-hidden="true" />
              SupportAI couldn&apos;t verify an answer from the available knowledge. Check the linked ticket for human follow-up.
            </span>
          </Alert>
        )}
        <div ref={scrollRef} />
      </div>

      {canRespond && !isFinished && (
        <div className="space-y-3 border-t border-neutral-200 pt-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleAsk();
            }}
            className="space-y-2"
          >
            <label htmlFor="private-ai-question" className="flex items-center gap-2 text-xs font-medium text-neutral-500">
              <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
              Ask SupportAI privately — never sent to the customer
            </label>
            <div className="flex gap-2">
              <input
                id="private-ai-question"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Ask about company policy or a knowledge source…"
                className="h-11 flex-1 rounded-md border border-neutral-300 px-4 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <Button type="submit" isLoading={askQuestion.isPending} disabled={!question.trim()}>
                <ArrowUpCircle className="h-4 w-4" aria-hidden="true" />
                Ask AI
              </Button>
            </div>
          </form>

          {canReplyToCustomer && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void handleReply();
              }}
              className="space-y-2"
            >
              <label htmlFor="customer-reply" className="text-xs font-medium text-neutral-500">
                Reply to customer — visible in their support conversation
              </label>
              <div className="flex gap-2">
                <input
                  id="customer-reply"
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="Write a customer-visible reply…"
                  className="h-11 flex-1 rounded-md border border-neutral-300 px-4 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <Button type="submit" isLoading={replyToCustomer.isPending} disabled={!reply.trim()}>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Send
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
