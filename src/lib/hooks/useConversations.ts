import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { conversationsApi } from "@/lib/api/conversations";
import type { AgentReplyRequest, AskQuestionRequest } from "@/types/api";

const KEYS = {
  list: (orgId: string) => ["conversations", orgId] as const,
  detail: (orgId: string, conversationId: string) =>
    ["conversations", orgId, "detail", conversationId] as const,
  messages: (orgId: string, conversationId: string) =>
    ["conversations", orgId, conversationId, "messages"] as const,
};

export function useConversations(orgId: string) {
  return useQuery({
    queryKey: KEYS.list(orgId),
    queryFn: () => conversationsApi.list(orgId),
  });
}

export function useConversation(orgId: string, conversationId: string) {
  return useQuery({
    queryKey: KEYS.detail(orgId, conversationId),
    queryFn: () => conversationsApi.get(orgId, conversationId),
  });
}

export function useConversationMessages(
  orgId: string,
  conversationId: string | null,
) {
  return useQuery({
    queryKey: KEYS.messages(orgId, conversationId ?? ""),
    queryFn: () => conversationsApi.listMessages(orgId, conversationId!),
    enabled: conversationId != null,
  });
}

export function useCreateConversation(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (customerId: string | null) =>
      conversationsApi.create(orgId, { customer_id: customerId ?? undefined }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: KEYS.list(orgId) }),
  });
}

export function useAskQuestion(orgId: string, conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: AskQuestionRequest) =>
      conversationsApi.askQuestion(orgId, conversationId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: KEYS.messages(orgId, conversationId),
      });
      queryClient.invalidateQueries({ queryKey: KEYS.list(orgId) });
      queryClient.invalidateQueries({ queryKey: ["tickets", orgId] });
    },
  });
}

export function useReplyToCustomer(orgId: string, conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: AgentReplyRequest) =>
      conversationsApi.reply(orgId, conversationId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: KEYS.messages(orgId, conversationId),
      });
      queryClient.invalidateQueries({ queryKey: KEYS.list(orgId) });
      queryClient.invalidateQueries({ queryKey: ["tickets", orgId] });
    },
  });
}

export function useEscalateConversation(orgId: string, conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => conversationsApi.escalate(orgId, conversationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.list(orgId) });
      queryClient.invalidateQueries({ queryKey: ["tickets", orgId] });
    },
  });
}
