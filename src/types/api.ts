/**
 * Types mirror backend Pydantic schemas. Keep these contracts in sync with app/schemas/.
 */

export interface RegisterRequest {
  email: string;
  password: string;
  full_name: string;
  organization_name: string;
  organization_slug: string;
}
export interface LoginRequest {
  email: string;
  password: string;
  organization_slug: string;
}
export interface AccessTokenResponse {
  access_token: string;
  token_type: string;
  expires_in_minutes: number;
}
export interface UserPublic {
  id: string;
  email: string;
  full_name: string;
}
export interface InviteRequest {
  email: string;
  full_name: string;
  role: "admin" | "agent" | "viewer";
}
export interface InviteResponse {
  user_id: string;
  email: string;
  invite_token: string;
  expires_in_hours: number;
}
export interface AcceptInviteRequest {
  token: string;
  password: string;
}
export interface PasswordResetRequestRequest {
  email: string;
}
export interface PasswordResetConfirmRequest {
  token: string;
  new_password: string;
}

export type ConversationStatus = "open" | "escalated" | "in_progress" | "pending" | "resolved" | "closed";
export interface ConversationCreateRequest {
  customer_id?: string | null;
}
export interface ConversationPublic {
  id: string;
  customer_id: string | null;
  status: ConversationStatus;
  assigned_agent_id: string | null;
  created_at: string;
}
export interface AskQuestionRequest {
  question: string;
}
export interface AgentReplyRequest {
  message: string;
}
export interface CitationPublic {
  chunk_id: string;
  document_id: string;
  heading_path: string | null;
  excerpt: string;
}
export interface AnswerResponse {
  message: string;
  citations: CitationPublic[];
  low_confidence: boolean;
  escalated: boolean;
  ticket_id: string | null;
}
export type MessageRole = "customer" | "ai" | "agent" | "internal" | "internal_ai" | "system";
export interface MessagePublic {
  id: string;
  role: MessageRole;
  content: string;
  created_at: string;
  citations: CitationPublic[];
}
export interface MessageListResponse {
  messages: MessagePublic[];
}
export interface ConversationListResponse {
  conversations: ConversationPublic[];
}

export interface PublicSupportStartRequest {
  name: string;
  email: string;
  message: string;
}
export interface PublicSupportMessageRequest {
  message: string;
}
export interface PublicConversationSnapshot {
  conversation_id: string;
  status: ConversationStatus;
  ticket_id: string | null;
  messages: MessagePublic[];
}
export interface PublicSupportStartResponse extends PublicConversationSnapshot {
  customer_access_token: string;
}
export interface PublicSupportLink {
  organization_slug: string;
  path: string;
}

export interface CustomerCreateRequest {
  external_id?: string | null;
  email?: string | null;
  name?: string | null;
}
export interface CustomerPublic {
  id: string;
  external_id: string | null;
  email: string | null;
  name: string | null;
  created_at: string;
}
export interface CustomerListResponse {
  customers: CustomerPublic[];
}

export type DocumentStatus = "pending" | "processing" | "ready" | "failed";
export interface DocumentPublic {
  id: string;
  title: string;
  original_filename: string | null;
  mime_type: string | null;
  status: DocumentStatus;
  status_error: string | null;
  created_at: string;
  updated_at: string;
}
export interface DocumentListResponse {
  documents: DocumentPublic[];
}
export interface URLDocumentCreateRequest {
  url: string;
  title?: string | null;
}

export interface MembershipPublic {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: "owner" | "admin" | "agent" | "viewer";
  status: string;
  created_at: string;
}
export interface MembershipListResponse {
  memberships: MembershipPublic[];
}
export interface RoleChangeRequest {
  role: "admin" | "agent" | "viewer";
}

export type TicketStatus = "open" | "in_progress" | "pending" | "resolved" | "closed";
export type TicketPriority = "low" | "normal" | "high" | "urgent";
export interface TicketCreateRequest {
  customer_id: string;
  title: string;
  conversation_id?: string | null;
  priority?: TicketPriority;
}
export interface TicketPublic {
  id: string;
  title: string;
  status: TicketStatus;
  priority: TicketPriority;
  customer_id: string;
  customer_name: string | null;
  customer_email: string | null;
  conversation_id: string | null;
  assigned_agent_id: string | null;
  created_at: string;
}
export interface TicketListResponse {
  tickets: TicketPublic[];
}
export interface TicketNoteCreateRequest {
  content: string;
}
export interface TicketNotePublic {
  id: string;
  author_id: string;
  content: string;
  created_at: string;
}
export interface TicketNoteListResponse {
  notes: TicketNotePublic[];
}
export interface ApiErrorBody {
  detail: string | { msg: string; loc: (string | number)[] }[];
}
