"use client";

import Link from "next/link";
import { Briefcase, Clock3 } from "lucide-react";

import { useAuth } from "@/lib/auth/AuthContext";
import { useTickets } from "@/lib/hooks/useTickets";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/components/ui/StatusBadge";
import { formatRelativeTime } from "@/lib/utils/format";

export default function MyWorkPage() {
  const { orgId, role } = useAuth();
  const { data, isLoading, isError } = useTickets(orgId!, undefined, true, role === "agent");

  if (role !== "agent") {
    return (
      <div className="rounded-lg border border-neutral-200 bg-white p-6 text-sm text-neutral-600">
        My Work is available to support agents. Use the organization dashboard
        to manage team work.
      </div>
    );
  }

  const tickets = data?.tickets ?? [];
  const activeCount = tickets.filter(
    (ticket) => !["resolved", "closed"].includes(ticket.status),
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">My Work</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Your assigned customer cases and next actions.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center gap-3">
            <div className="rounded-lg bg-brand-50 p-3">
              <Briefcase className="h-5 w-5 text-brand-600" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Assigned tickets</p>
              {isLoading ? (
                <Skeleton className="mt-1 h-7 w-12" />
              ) : (
                <p className="text-2xl font-semibold text-neutral-900">
                  {tickets.length}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3">
            <div className="rounded-lg bg-brand-50 p-3">
              <Clock3 className="h-5 w-5 text-brand-600" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm text-neutral-500">Active work</p>
              {isLoading ? (
                <Skeleton className="mt-1 h-7 w-12" />
              ) : (
                <p className="text-2xl font-semibold text-neutral-900">
                  {activeCount}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Assigned to me</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-16 w-full" />
              ))}
            </div>
          ) : isError ? (
            <p className="text-sm text-danger-600">
              Couldn&apos;t load your work. Refresh and try again.
            </p>
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="You're all caught up"
              description="Tickets assigned to you will appear here."
            />
          ) : (
            <ul className="divide-y divide-neutral-200">
              {tickets.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    href={`/tickets/${ticket.id}`}
                    className="flex flex-col gap-3 py-4 transition-colors hover:bg-neutral-50 sm:flex-row sm:items-center sm:justify-between sm:px-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-neutral-900">
                        {ticket.title}
                      </p>
                      <p className="mt-1 text-xs text-neutral-500">
                        {ticket.customer_name ??
                          ticket.customer_email ??
                          "Customer"}{" "}
                        · Case {ticket.id.slice(0, 8)} · Created{" "}
                        {formatRelativeTime(ticket.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <TicketPriorityBadge priority={ticket.priority} />
                      <TicketStatusBadge status={ticket.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
