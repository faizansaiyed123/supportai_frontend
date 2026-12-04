"use client";

import Link from "next/link";
import { Copy, ExternalLink, FileText, Inbox, Ticket, Users } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { useConversations } from "@/lib/hooks/useConversations";
import { useTickets } from "@/lib/hooks/useTickets";
import { useDocuments } from "@/lib/hooks/useDocuments";
import { useCustomers } from "@/lib/hooks/useOrgResources";
import { usePublicSupportLink } from "@/lib/hooks/usePublicSupportLink";
import { Card, CardContent } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

function StatCard({
  href,
  icon: Icon,
  label,
  value,
  isLoading,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
  value: number | undefined;
  isLoading: boolean;
}) {
  return (
    <Link href={href}>
      <Card className="transition-shadow hover:shadow-md">
        <CardContent className="flex items-center gap-4">
          <div className="rounded-lg bg-brand-50 p-3">
            <Icon className="h-5 w-5 text-brand-600" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm text-neutral-500">{label}</p>
            {isLoading ? (
              <Skeleton className="mt-1 h-7 w-10" />
            ) : (
              <p className="text-2xl font-semibold text-neutral-900">{value}</p>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default function DashboardPage() {
  const { orgId, role } = useAuth();
  const canShareSupportPortal = role === "owner" || role === "admin";
  const supportLink = usePublicSupportLink(orgId, canShareSupportPortal);
  const { showToast } = useToast();
  const conversations = useConversations(orgId!);
  const tickets = useTickets(orgId!);
  const documents = useDocuments(orgId!);
  const customers = useCustomers(orgId!);

  const openTicketCount = tickets.data?.tickets.filter((t) => t.status === "open").length;

  const handleCopySupportLink = async () => {
    const path = supportLink.data?.path;
    if (!path) return;
    try {
      await navigator.clipboard.writeText(new URL(path, window.location.origin).toString());
      showToast("success", "Customer support link copied.");
    } catch {
      showToast("error", "Couldn't copy the support link. Open it and copy the URL from your browser.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-500">An overview of what&apos;s happening across your organization.</p>
      </div>

      {(role === "owner" || role === "admin") && (
        <div className="flex flex-col gap-3 rounded-lg border border-neutral-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-neutral-900">Customer support portal</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Share this page so customers can contact your support team.
            </p>
            {supportLink.isLoading ? (
              <Skeleton className="mt-2 h-4 w-48" />
            ) : supportLink.data ? (
              <code className="mt-2 block truncate text-xs text-neutral-700">{supportLink.data.path}</code>
            ) : (
              <p className="mt-2 text-xs text-danger-600">Support link unavailable. Check your organization access.</p>
            )}
          </div>
          {supportLink.data && (
            <div className="flex shrink-0 gap-2">
              <Button size="sm" variant="secondary" onClick={() => void handleCopySupportLink()}>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy link
              </Button>
              <a
                href={supportLink.data.path}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-md border border-neutral-300 px-3 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
              >
                Open <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          href="/conversations"
          icon={Inbox}
          label="Conversations"
          value={conversations.data?.conversations.length}
          isLoading={conversations.isLoading}
        />
        <StatCard href="/tickets" icon={Ticket} label="Open tickets" value={openTicketCount} isLoading={tickets.isLoading} />
        <StatCard
          href="/documents"
          icon={FileText}
          label="Knowledge base articles"
          value={documents.data?.documents.length}
          isLoading={documents.isLoading}
        />
        <StatCard href="/customers" icon={Users} label="Customers" value={customers.data?.customers.length} isLoading={customers.isLoading} />
      </div>
    </div>
  );
}
