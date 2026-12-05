"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Inbox, Plus } from "lucide-react";

import { useAuth } from "@/lib/auth/AuthContext";
import { roleCan } from "@/lib/auth/permissions";
import { useConversations, useCreateConversation } from "@/lib/hooks/useConversations";
import { useCustomers } from "@/lib/hooks/useOrgResources";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/Table";
import { TableRowSkeleton } from "@/components/ui/Skeleton";
import { Skeleton } from "@/components/ui/Skeleton";
import { ConversationStatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { formatRelativeTime } from "@/lib/utils/format";

function CreateConversationModal({
  orgId,
  isOpen,
  onClose,
}: {
  orgId: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const router = useRouter();
  const { data: customersData } = useCustomers(orgId);
  const createConversation = useCreateConversation(orgId);

  const customers = customersData?.customers ?? [];
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const handleClose = () => {
    setSelectedCustomerId(null);
    onClose();
  };

  const onSubmit = async () => {
    try {
      const conversation = await createConversation.mutateAsync(selectedCustomerId);
      showToast("success", "Conversation started.");
      handleClose();
      router.push(`/conversations/${conversation.id}`);
    } catch {
      showToast("error", "Couldn't start a conversation. Please try again.");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="New conversation">
      {customers.length === 0 ? (
        <p className="text-sm text-neutral-500">
          You need at least one customer before starting a conversation.{" "}
          <a
            href="/customers"
            className="font-medium text-brand-600 hover:text-brand-700"
          >
            Add one first
          </a>
          .
        </p>
      ) : (
        <>
          <Select
            label="Customer"
            value={selectedCustomerId ?? ""}
            onChange={(e) => setSelectedCustomerId(e.target.value || null)}
          >
            <option value="">Select a customer</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name ?? customer.email ?? customer.id}
              </option>
            ))}
          </Select>
          <Button
            onClick={onSubmit}
            className="w-full"
            disabled={!selectedCustomerId}
            isLoading={false}
          >
            Start conversation
          </Button>
        </>
      )}
    </Modal>
  );
}

export default function ConversationsPage() {
  const { orgId, role } = useAuth();
  const canRespond = roleCan(role, "conversations:respond");
  const router = useRouter();
  const { showToast } = useToast();
  const { data, isLoading, isError } = useConversations(orgId!);
  const createConversation = useCreateConversation(orgId!);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleNewConversation = () => {
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Conversations</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Ask your knowledge base questions and review past answers.
          </p>
        </div>
        {canRespond && (
          <Button onClick={handleNewConversation} isLoading={false}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New conversation
          </Button>
        )}
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-5 text-sm text-danger-600">
            Couldn&apos;t load conversations. Please refresh.
          </div>
        ) : data!.conversations.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No conversations yet"
            description="Start one to ask your knowledge base a question."
            action={
              canRespond ? (
                <Button size="sm" onClick={handleNewConversation}>
                  Start a conversation
                </Button>
              ) : undefined
            }
          />
        ) : (
          <ul className="divide-y divide-neutral-200">
            {data!.conversations.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => router.push(`/conversations/${c.id}`)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-neutral-50"
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      Conversation {c.id.slice(0, 8)}
                    </p>
                    <p className="text-xs text-neutral-500">
                      Started {formatRelativeTime(c.created_at)}
                    </p>
                  </div>
                  <ConversationStatusBadge status={c.status} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <CreateConversationModal
        orgId={orgId!}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}
