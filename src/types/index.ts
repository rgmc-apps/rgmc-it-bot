import { ConversationReference } from 'botbuilder';

export interface Ticket {
  id: string;
  ticket_number: string | null;
  title: string | null;
  description: string;
  status: string;
  priority: string | null;
  urgency: string | null;
  assigned_to: string | null;
  employee_name: string;
  company_name: string;
  department: string;
  site_name: string;
  ticket_type: string | null;
  request_category: string | null;
  request_subcategory: string | null;
  email: string;
  viber_number: string;
  from_helpdesk: boolean;
  created_at: string;
  resolved_at: string | null;
  resolution_notes: string | null;
  resolved_by: string | null;
  attachment_urls: string[] | null;
}

export interface TicketChange {
  from: string | null;
  to: string | null;
}

export interface TicketChanges {
  [field: string]: TicketChange;
}

export interface BotSubscription {
  id: string;
  channel_id: string;
  service_url: string;
  conversation_ref: Partial<ConversationReference>;
  tenant_id: string | null;
  team_id: string | null;
  channel_name: string | null;
  registration_code: string;
  priority_filter: string[] | null;
  type_filter: string[] | null;
  department_filter: string | null;
  category_filter: string | null;
  notify_created: boolean;
  notify_updated: boolean;
  notify_resolved: boolean;
  created_at: string;
  updated_at: string;
}

export interface PoUploadSubscription {
  id: string;
  channel_id: string;
  service_url: string;
  conversation_ref: Partial<ConversationReference>;
  tenant_id: string | null;
  team_id: string | null;
  channel_name: string | null;
  notify_po_bc: boolean;
  notify_po_buffer: boolean;
  notify_po_uploads_today: boolean;
  created_at: string;
  updated_at: string;
}

// ── PO upload (POUL SO import) notifications ───────────────────────────────────
// Mirrors rgmc-worker-pool's so_import_worker.py _create_order result dict and
// _send_batch_notification/_send_unmatched_items_notification email content —
// same data, rendered as a compact Teams card instead of (in addition to) email.

export interface PoUploadOrderResult {
  po_ref: string;
  order_no: string;
  customer_name: string;
  branch_name: string;
  resolution_tier: string | null;
  lines_created: number;
  lines_skipped: number;
  from_buffer?: boolean;
  // reason is "no_item_reference" (SKU itself was blank) or "item_not_matched" (SKU
  // given but no BC item reference matched it) — undefined for older payloads that
  // predate this split, where both cases were lumped together.
  unmatched_items?: { sku: string | null; description: string | null; reason?: string }[];
  // Whether this PO actually made it into MSSQL (IMS) this run — undefined/null means
  // unknown (e.g. a buffered retry with no MSSQL-insert data recorded). Reported
  // separately from the BC outcome (this result existing in `successes` at all).
  mssql_inserted?: boolean | null;
}

export interface PoUploadErrorResult {
  po_ref: string;
  error: string;
  attempt_count?: number;
  mssql_inserted?: boolean | null;
}

export interface PoUploadBatchPayload {
  event: 'po.batch';
  label: string;            // e.g. "POUL SO Import", "POUL SO Reprocess-Buffer"
  company: string;
  src_company: string;
  successes: PoUploadOrderResult[];
  errors: PoUploadErrorResult[];
}

export interface PoUploadUnmatchedPayload {
  event: 'po.unmatched';
  label: string;
  company: string;
  src_company: string;
  flagged: PoUploadOrderResult[];   // successes with a non-empty unmatched_items
}

// ── BC-only retrigger notification ──────────────────────────────────────────────
// Sent by rgmc-worker-pool's so_import_worker.py (bot_notify.notify_bc_retrigger)
// when a "Retrigger BC only" action (Search/Handoff History tabs) completes —
// distinct from po.batch above, which models a full upload run.

export interface BcRetriggerPayload {
  event: 'bc.retrigger';
  label: string;
  companies: string[];
  po_ref_numbers: string[];
  // Whichever of _run_sync_from_cloudsql's or _run_backfill_from_cloudsql's own
  // summary dict shape was returned — passed through as-is, not reshaped.
  summary: Record<string, number>;
  requested_by: { name?: string; email?: string; department?: string; company?: string };
}

// ── Daily PO upload status check (rgmc-worker-pool's so_import_worker.py,
// _run_daily_upload_check / bot_notify.notify_uploads_today) — a Cloud Scheduler
// digest (6am Asia/Manila), distinct from po.batch/po.unmatched above which fire per
// upload run. bc_company null means this source company has no BC company configured
// at all (e.g. MTC) — permanently pending by design, not a failure.

export interface PoUploadsTodayBufferedPo {
  po_ref: string;
  customer_name: string;
  last_error: string;
}

export interface PoUploadsTodayCompanyResult {
  company_name: string;
  bc_company: string | null;
  total: number;
  in_bc: number;
  buffered: number;
  not_yet_processed: number;
  buffered_pos: PoUploadsTodayBufferedPo[];
  not_yet_processed_pos: string[];
}

export interface PoUploadsTodayPayload {
  event: 'po.uploads_today';
  date_from: string;
  date_to: string;
  companies: PoUploadsTodayCompanyResult[];
}

export interface RegistrationCode {
  code: string;
  label: string | null;
  used: boolean;
  used_by_channel: string | null;
  created_at: string;
  expires_at: string | null;
}

export interface BotUserLink {
  id: string;
  username: string;
  email: string | null;
  aad_object_id: string | null;
  service_url: string;
  conversation_ref: Partial<ConversationReference>;
  tenant_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface BotTicketFollower {
  id: string;
  ticket_number: string;
  conversation_id: string;
  email: string | null;
  service_url: string;
  conversation_ref: Partial<ConversationReference>;
  tenant_id: string | null;
  created_at: string;
  updated_at: string;
}

export type MentionEntityType = 'issue' | 'epic' | 'dev_item' | 'task';

export interface MentionPayload {
  event: 'mention.created';
  mentioned_username: string;
  by_username: string;
  by_display_name?: string | null;
  entity_type: MentionEntityType;
  entity_id: string;
  entity_label: string;
  comment_excerpt: string;
  url?: string | null;
}

export interface AssignmentPayload {
  event: 'assignment.created';
  assigned_username: string;
  assigned_by: string;
  assigned_by_display_name?: string | null;
  entity_type: MentionEntityType;
  entity_id: string;
  entity_label: string;
  title: string;
  url?: string | null;
}

export interface NotifyTicketPayload {
  event: 'ticket.created' | 'ticket.updated';
  ticket: Ticket;
  changes?: TicketChanges;
}

export interface Outage {
  id: string;
  site_name: string;
  error_code: string;
  status: 'open' | 'ongoing' | 'resolved';
  issue_ids: string[];
  notification_count: number;
  triggered_at: string;
  resolved_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotifyOutagePayload {
  event: 'outage.detected';
  outage: Outage;
  issue_count: number;
}

export interface System {
  id: string;
  name: string;
  tags: string | null;
  primary_url: string | null;
  primary_label: string | null;
  backup_url: string | null;
  backup_label: string | null;
  category: string | null;
}

export interface PingResult {
  id: string;
  name: string;
  url?: string;
  status: 'ok' | 'error' | 'timeout' | 'down' | 'no_url';
  http_status?: number;
  latency_ms?: number;
  error?: string;
}
