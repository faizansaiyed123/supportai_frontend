import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ticketsApi } from "@/lib/api/tickets";
import type {
  TicketCreateRequest,
  TicketNoteCreateRequest,
  TicketStatus,
} from "@/types/api";

const KEYS = {
  list: (orgId: string, statusFilter?: TicketStatus, mine = false) =>
    ["tickets", orgId, statusFilter ?? "all", mine ? "mine" : "all-assignees"] as const,
  detail: (orgId: string, ticketId: string) =>
    ["tickets", orgId, "detail", ticketId] as const,
  notes: (orgId: string, ticketId: string) =>
    ["tickets", orgId, "detail", ticketId, "notes"] as const,
};

export function useTickets(
  orgId: string,
  statusFilter?: TicketStatus,
  mine = false,
  enabled = true,
) {
  return useQuery({
    queryKey: KEYS.list(orgId, statusFilter, mine),
    queryFn: () => ticketsApi.list(orgId, statusFilter, mine),
    enabled,
    refetchInterval: mine ? 15000 : false,
  });
}

export function useTicket(orgId: string, ticketId: string) {
  return useQuery({
    queryKey: KEYS.detail(orgId, ticketId),
    queryFn: () => ticketsApi.get(orgId, ticketId),
  });
}

export function useTicketNotes(orgId: string, ticketId: string) {
  return useQuery({
    queryKey: KEYS.notes(orgId, ticketId),
    queryFn: () => ticketsApi.listNotes(orgId, ticketId),
  });
}

export function useCreateTicket(orgId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: TicketCreateRequest) =>
      ticketsApi.create(orgId, request),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["tickets", orgId] }),
  });
}

export function useUpdateTicketStatus(orgId: string, ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (status: TicketStatus) =>
      ticketsApi.updateStatus(orgId, ticketId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.detail(orgId, ticketId) });
      queryClient.invalidateQueries({ queryKey: ["tickets", orgId] });
      queryClient.invalidateQueries({ queryKey: ["conversations", orgId] });
    },
  });
}

export function useAssignTicket(orgId: string, ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (agentId: string) =>
      ticketsApi.assign(orgId, ticketId, agentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.detail(orgId, ticketId) });
      queryClient.invalidateQueries({ queryKey: ["tickets", orgId] });
      queryClient.invalidateQueries({ queryKey: ["conversations", orgId] });
    },
  });
}

export function useAddTicketNote(orgId: string, ticketId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: TicketNoteCreateRequest) =>
      ticketsApi.addNote(orgId, ticketId, request),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: KEYS.notes(orgId, ticketId) }),
  });
}
