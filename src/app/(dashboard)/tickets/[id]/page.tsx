"use client";

import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ExternalLink, Send } from "lucide-react";

import { useAuth } from "@/lib/auth/AuthContext";
import { useMemberships } from "@/lib/hooks/useOrgResources";
import {
  useAddTicketNote,
  useAssignTicket,
  useTicket,
  useTicketNotes,
  useUpdateTicketStatus,
} from "@/lib/hooks/useTickets";
import { roleCan } from "@/lib/auth/permissions";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { TextArea } from "@/components/ui/TextArea";
import { Skeleton } from "@/components/ui/Skeleton";
import { Alert } from "@/components/ui/Alert";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { formatDateTime } from "@/lib/utils/format";
import type { TicketStatus } from "@/types/api";

const NEXT_STATUSES: Record<TicketStatus, TicketStatus[]> = {
  open: ["in_progress", "closed"],
  in_progress: ["pending", "resolved", "open", "closed"],
  pending: ["in_progress", "resolved", "closed"],
  resolved: ["closed", "open"],
  closed: [],
};

export default function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: ticketId } = use(params);
  const { orgId, role } = useAuth();
  const canManage = roleCan(role, "tickets:manage");
  const canAssign = role === "owner" || role === "admin";
  const router = useRouter();
  const { showToast } = useToast();

  const { data: ticket, isLoading, isError } = useTicket(orgId!, ticketId);
  const { data: notesData } = useTicketNotes(orgId!, ticketId);
  const { data: membershipsData } = useMemberships(orgId!, roleCan(role, "members:read"));
  const updateStatus = useUpdateTicketStatus(orgId!, ticketId);
  const assignTicket = useAssignTicket(orgId!, ticketId);
  const addNote = useAddTicketNote(orgId!, ticketId);
  const [noteText, setNoteText] = useState("");

  const handleStatusChange = async (nextStatus: TicketStatus) => {
    try {
      await updateStatus.mutateAsync(nextStatus);
      showToast("success", "Ticket and linked conversation status updated.");
    } catch {
      showToast("error", "That status transition could not be applied.");
    }
  };

  const handleAssign = async (agentId: string) => {
    if (!agentId) return;
    try {
      await assignTicket.mutateAsync(agentId);
      showToast("success", "Ticket and conversation assigned.");
    } catch {
      showToast(
        "error",
        "Couldn't assign this ticket. Choose an active agent in this organization.",
      );
    }
  };

  const handleAddNote = async () => {
    const content = noteText.trim();
    if (!content) return;
    try {
      await addNote.mutateAsync({ content });
      setNoteText("");
      showToast("success", "Internal note added.");
    } catch {
      showToast("error", "Couldn't add the internal note.");
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (isError || !ticket) {
    return (
      <Alert tone="danger">
        Couldn&apos;t load this ticket. It may not exist or may not be assigned to you.
      </Alert>
    );
  }

  const members = membershipsData?.memberships ?? [];
  const activeAgents = members.filter(
    (member) => member.role === "agent" && member.status === "active",
  );
  const currentAssignee = members.find(
    (member) => member.user_id === ticket.assigned_agent_id,
  );
  const availableStatuses = [
    ticket.status,
    ...NEXT_STATUSES[ticket.status],
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push(role === "agent" ? "/my-work" : "/tickets")}
          aria-label="Back to tickets"
          className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold text-neutral-900">
            {ticket.title}
          </h1>
          <p className="mt-1 text-xs text-neutral-500">
            Ticket {ticket.id.slice(0, 8)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              <p className="text-sm font-medium text-neutral-900">
                {ticket.customer_name ?? "Customer"}
              </p>
              {ticket.customer_email && (
                <p className="text-sm text-neutral-500">
                  {ticket.customer_email}
                </p>
              )}
            </CardContent>
          </Card>

          {ticket.conversation_id && (
            <Card>
              <CardContent className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-neutral-900">
                    Customer conversation
                  </p>
                  <p className="mt-1 text-xs text-neutral-500">
                    Read the original messages, AI answer and reply to the customer.
                  </p>
                </div>
                <Link
                  href={`/conversations/${ticket.conversation_id}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  Open conversation
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </Link>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Internal notes</CardTitle>
                <p className="mt-1 text-xs font-normal text-neutral-500">
                  Visible to your organization&apos;s support team only. Customers
                  cannot access these notes.
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {(notesData?.notes ?? []).length === 0 ? (
                <p className="text-sm text-neutral-500">No internal notes yet.</p>
              ) : (
                <ul className="space-y-3">
                  {notesData!.notes.map((note) => (
                    <li
                      key={note.id}
                      className="rounded-md bg-neutral-50 p-3 text-sm"
                    >
                      <p className="whitespace-pre-wrap text-neutral-800">
                        {note.content}
                      </p>
                      <p className="mt-1 text-xs text-neutral-400">
                        {formatDateTime(note.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {canManage && ticket.status !== "closed" && (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleAddNote();
                  }}
                  className="flex gap-2"
                >
                  <TextArea
                    aria-label="Internal note"
                    value={noteText}
                    onChange={(event) => setNoteText(event.target.value)}
                    placeholder="Add an internal note (not visible to the customer)…"
                    className="min-h-16 flex-1"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    isLoading={addNote.isPending}
                    disabled={!noteText.trim()}
                    className="self-end"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Ticket details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-neutral-500">Status</span>
                <TicketStatusBadge status={ticket.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-neutral-500">Priority</span>
                <TicketPriorityBadge priority={ticket.priority} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-neutral-500">Assigned to</span>
                <span className="text-right text-sm text-neutral-900">
                  {ticket.assigned_agent_id
                    ? currentAssignee?.full_name ?? "Assigned agent"
                    : "Unassigned"}
                </span>
              </div>

              {canManage && ticket.status !== "closed" && (
                <Select
                  label="Update status"
                  value={ticket.status}
                  onChange={(event) =>
                    void handleStatusChange(event.target.value as TicketStatus)
                  }
                  disabled={updateStatus.isPending}
                >
                  {availableStatuses.map((status) => (
                    <option key={status} value={status}>
                      {status.replace("_", " ")}
                    </option>
                  ))}
                </Select>
              )}

              {canAssign && !["resolved", "closed"].includes(ticket.status) && (
                <Select
                  label="Assign to active agent"
                  defaultValue=""
                  onChange={(event) => void handleAssign(event.target.value)}
                  disabled={assignTicket.isPending}
                >
                  <option value="">
                    {ticket.assigned_agent_id ? "Reassign…" : "Select an agent"}
                  </option>
                  {activeAgents.map((member) => (
                    <option key={member.id} value={member.user_id}>
                      {member.full_name}
                    </option>
                  ))}
                </Select>
              )}

              <p className="text-xs text-neutral-400">
                Created {formatDateTime(ticket.created_at)}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
