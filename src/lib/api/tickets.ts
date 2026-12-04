import { apiFetch } from "./client";
import type {
  TicketCreateRequest,
  TicketListResponse,
  TicketNoteCreateRequest,
  TicketNoteListResponse,
  TicketNotePublic,
  TicketPublic,
  TicketStatus,
} from "@/types/api";

export const ticketsApi = {
  list: (orgId: string, statusFilter?: TicketStatus, mine = false) => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (mine) params.set("mine", "true");
    const query = params.toString();
    return apiFetch<TicketListResponse>(
      `/orgs/${orgId}/tickets${query ? `?${query}` : ""}`,
    );
  },

  get: (orgId: string, ticketId: string) =>
    apiFetch<TicketPublic>(`/orgs/${orgId}/tickets/${ticketId}`),

  create: (orgId: string, request: TicketCreateRequest) =>
    apiFetch<TicketPublic>(`/orgs/${orgId}/tickets`, {
      method: "POST",
      body: request,
    }),

  assign: (orgId: string, ticketId: string, agentId: string) => {
    const params = new URLSearchParams({ agent_id: agentId });
    return apiFetch<TicketPublic>(
      `/orgs/${orgId}/tickets/${ticketId}/assign?${params.toString()}`,
      { method: "POST" },
    );
  },

  updateStatus: (
    orgId: string,
    ticketId: string,
    ticketStatus: TicketStatus,
  ) =>
    apiFetch<TicketPublic>(
      `/orgs/${orgId}/tickets/${ticketId}/status`,
      { method: "POST", body: { status: ticketStatus } },
    ),

  listNotes: (orgId: string, ticketId: string) =>
    apiFetch<TicketNoteListResponse>(
      `/orgs/${orgId}/tickets/${ticketId}/notes`,
    ),

  addNote: (
    orgId: string,
    ticketId: string,
    request: TicketNoteCreateRequest,
  ) =>
    apiFetch<TicketNotePublic>(
      `/orgs/${orgId}/tickets/${ticketId}/notes`,
      { method: "POST", body: request },
    ),
};
