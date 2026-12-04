import { apiFetch } from "./client";
import type {
  AgentReplyRequest,
  AnswerResponse,
  AskQuestionRequest,
  ConversationCreateRequest,
  ConversationListResponse,
  ConversationPublic,
  MessageListResponse,
  MessagePublic,
} from "@/types/api";

export const conversationsApi = {
  list: (orgId: string) =>
    apiFetch<ConversationListResponse>(`/orgs/${orgId}/conversations`),

  get: (orgId: string, conversationId: string) =>
    apiFetch<ConversationPublic>(
      `/orgs/${orgId}/conversations/${conversationId}`,
    ),

  listMessages: (orgId: string, conversationId: string) =>
    apiFetch<MessageListResponse>(
      `/orgs/${orgId}/conversations/${conversationId}/messages`,
    ),

  create: (orgId: string, request: ConversationCreateRequest = {}) =>
    apiFetch<ConversationPublic>(`/orgs/${orgId}/conversations`, {
      method: "POST",
      body: request,
    }),

  askQuestion: (
    orgId: string,
    conversationId: string,
    request: AskQuestionRequest,
  ) =>
    apiFetch<AnswerResponse>(
      `/orgs/${orgId}/conversations/${conversationId}/messages`,
      { method: "POST", body: request },
    ),

  reply: (
    orgId: string,
    conversationId: string,
    request: AgentReplyRequest,
  ) =>
    apiFetch<MessagePublic>(
      `/orgs/${orgId}/conversations/${conversationId}/replies`,
      { method: "POST", body: request },
    ),

  escalate: (orgId: string, conversationId: string) =>
    apiFetch<ConversationPublic>(
      `/orgs/${orgId}/conversations/${conversationId}/escalate`,
      { method: "POST" },
    ),
};
