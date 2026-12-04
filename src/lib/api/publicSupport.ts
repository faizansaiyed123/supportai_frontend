import { apiFetch } from "./client";
import type {
  PublicConversationSnapshot,
  PublicSupportLink,
  PublicSupportMessageRequest,
  PublicSupportStartRequest,
  PublicSupportStartResponse,
} from "@/types/api";

const threadHeaders = (accessToken: string) => ({
  "X-Support-Conversation-Token": accessToken,
});

export const publicSupportApi = {
  getLink: (orgId: string) =>
    apiFetch<PublicSupportLink>(`/orgs/${orgId}/support-link`),

  start: (organizationSlug: string, request: PublicSupportStartRequest) =>
    apiFetch<PublicSupportStartResponse>(
      `/public/orgs/${encodeURIComponent(organizationSlug)}/conversations`,
      { method: "POST", body: request, skipAuthRetry: true },
    ),

  get: (conversationId: string, accessToken: string) =>
    apiFetch<PublicConversationSnapshot>(`/public/conversations/${conversationId}`, {
      headers: threadHeaders(accessToken),
      skipAuthRetry: true,
    }),

  send: (conversationId: string, accessToken: string, request: PublicSupportMessageRequest) =>
    apiFetch<PublicConversationSnapshot>(`/public/conversations/${conversationId}/messages`, {
      method: "POST",
      body: request,
      headers: threadHeaders(accessToken),
      skipAuthRetry: true,
    }),
};
