import { createClient } from '@supabase/supabase-js';
import { ConversationReference } from 'botbuilder';
import { config } from '../config';
import { BotSubscription, BotTicketFollower, BotUserLink, PoUploadSubscription, RegistrationCode, System, Ticket } from '../types';

export const db = createClient(config.supabaseUrl, config.supabaseKey);

// ─── Tickets ──────────────────────────────────────────────────────────────────

export async function getTicketByNumber(ticketNumber: string): Promise<Ticket | null> {
  const normalized = ticketNumber.toUpperCase().trim();
  const { data, error } = await db
    .from('issues')
    .select('*')
    .or(`ticket_number.eq.${normalized},ticket_number.ilike.${normalized}`)
    .limit(1)
    .single();
  if (error || !data) return null;
  return data as Ticket;
}

// ─── Systems ──────────────────────────────────────────────────────────────────

export async function findSystemsByTag(site: string): Promise<System[]> {
  const { data, error } = await db
    .from('systems')
    .select('id, name, tags, primary_url, primary_label, backup_url, backup_label, category')
    .not('tags', 'is', null);
  if (error || !data) return [];
  const needle = site.toLowerCase().trim();
  return (data as System[]).filter(s => {
    if (!s.tags) return false;
    return s.tags.split(',').map(t => t.trim().toLowerCase()).includes(needle);
  });
}

// ─── Subscriptions ────────────────────────────────────────────────────────────

export async function getSubscriptionByChannelId(channelId: string): Promise<BotSubscription | null> {
  const { data, error } = await db
    .from('bot_subscriptions')
    .select('*')
    .eq('channel_id', channelId)
    .single();
  if (error || !data) return null;
  return data as BotSubscription;
}

export async function getAllSubscriptions(): Promise<BotSubscription[]> {
  const { data, error } = await db
    .from('bot_subscriptions')
    .select('*');
  if (error || !data) return [];
  return data as BotSubscription[];
}

export async function subscribeChannelDirect(params: {
  channelId: string;
  serviceUrl: string;
  conversationRef: Partial<ConversationReference>;
  tenantId: string | null;
  teamId: string | null;
  channelName: string | null;
  notifyCreated: boolean;
  notifyUpdated: boolean;
  notifyResolved: boolean;
  departmentFilter: string | null;
  categoryFilter: string | null;
}): Promise<BotSubscription | null> {
  const internalCode = `SUB-${generateRandomCode()}`;
  const { data, error } = await db
    .from('bot_subscriptions')
    .upsert({
      channel_id: params.channelId,
      service_url: params.serviceUrl,
      conversation_ref: params.conversationRef,
      tenant_id: params.tenantId,
      team_id: params.teamId,
      channel_name: params.channelName,
      registration_code: internalCode,
      notify_created: params.notifyCreated,
      notify_updated: params.notifyUpdated,
      notify_resolved: params.notifyResolved,
      department_filter: params.departmentFilter,
      category_filter: params.categoryFilter,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'channel_id' })
    .select()
    .single();
  if (error) {
    console.error('subscribeChannelDirect error:', error.message);
    return null;
  }
  return data as BotSubscription;
}

export async function createSubscription(params: {
  channelId: string;
  serviceUrl: string;
  conversationRef: Partial<ConversationReference>;
  tenantId: string | null;
  teamId: string | null;
  channelName: string | null;
  registrationCode: string;
}): Promise<BotSubscription | null> {
  const { data, error } = await db
    .from('bot_subscriptions')
    .upsert({
      channel_id: params.channelId,
      service_url: params.serviceUrl,
      conversation_ref: params.conversationRef,
      tenant_id: params.tenantId,
      team_id: params.teamId,
      channel_name: params.channelName,
      registration_code: params.registrationCode,
      notify_created: true,
      notify_updated: true,
      notify_resolved: true,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'channel_id' })
    .select()
    .single();
  if (error) {
    console.error('createSubscription error:', error.message);
    return null;
  }
  return data as BotSubscription;
}

export async function deleteSubscription(channelId: string): Promise<boolean> {
  const { error } = await db
    .from('bot_subscriptions')
    .delete()
    .eq('channel_id', channelId);
  return !error;
}

export async function updateSubscriptionFilters(
  channelId: string,
  filters: {
    priority_filter?: string[] | null;
    type_filter?: string[] | null;
    department_filter?: string | null;
    category_filter?: string | null;
    notify_created?: boolean;
    notify_updated?: boolean;
    notify_resolved?: boolean;
  }
): Promise<boolean> {
  const { error } = await db
    .from('bot_subscriptions')
    .update({ ...filters, updated_at: new Date().toISOString() })
    .eq('channel_id', channelId);
  return !error;
}

// ─── PO upload subscriptions ───────────────────────────────────────────────────

export async function getPoUploadSubscriptionByChannelId(channelId: string): Promise<PoUploadSubscription | null> {
  const { data, error } = await db
    .from('po_upload_subscriptions')
    .select('*')
    .eq('channel_id', channelId)
    .single();
  if (error || !data) return null;
  return data as PoUploadSubscription;
}

export async function getAllPoUploadSubscriptions(): Promise<PoUploadSubscription[]> {
  const { data, error } = await db
    .from('po_upload_subscriptions')
    .select('*');
  if (error || !data) return [];
  return data as PoUploadSubscription[];
}

export async function subscribePoUploadChannel(params: {
  channelId: string;
  serviceUrl: string;
  conversationRef: Partial<ConversationReference>;
  tenantId: string | null;
  teamId: string | null;
  channelName: string | null;
  notifyPoBc: boolean;
  notifyPoBuffer: boolean;
  notifyPoUploadsToday: boolean;
}): Promise<PoUploadSubscription | null> {
  const { data, error } = await db
    .from('po_upload_subscriptions')
    .upsert({
      channel_id: params.channelId,
      service_url: params.serviceUrl,
      conversation_ref: params.conversationRef,
      tenant_id: params.tenantId,
      team_id: params.teamId,
      channel_name: params.channelName,
      notify_po_bc: params.notifyPoBc,
      notify_po_buffer: params.notifyPoBuffer,
      notify_po_uploads_today: params.notifyPoUploadsToday,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'channel_id' })
    .select()
    .single();
  if (error) {
    console.error('subscribePoUploadChannel error:', error.message);
    return null;
  }
  return data as PoUploadSubscription;
}

export async function deletePoUploadSubscription(channelId: string): Promise<boolean> {
  const { error } = await db
    .from('po_upload_subscriptions')
    .delete()
    .eq('channel_id', channelId);
  return !error;
}

// ─── Registration codes ───────────────────────────────────────────────────────

export async function getRegistrationCode(code: string): Promise<RegistrationCode | null> {
  const { data, error } = await db
    .from('bot_registration_codes')
    .select('*')
    .eq('code', code.toUpperCase())
    .single();
  if (error || !data) return null;
  return data as RegistrationCode;
}

export async function markCodeUsed(code: string, channelId: string): Promise<void> {
  await db
    .from('bot_registration_codes')
    .update({ used: true, used_by_channel: channelId })
    .eq('code', code.toUpperCase());
}

export async function createRegistrationCode(label: string | null): Promise<RegistrationCode | null> {
  const code = generateRandomCode();
  const { data, error } = await db
    .from('bot_registration_codes')
    .insert({ code, label, used: false })
    .select()
    .single();
  if (error) {
    console.error('createRegistrationCode error:', error.message);
    return null;
  }
  return data as RegistrationCode;
}

export async function listRegistrationCodes(): Promise<RegistrationCode[]> {
  const { data, error } = await db
    .from('bot_registration_codes')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as RegistrationCode[];
}

// ─── Per-user links (personal DM notifications) ───────────────────────────────

export async function usernameExists(username: string): Promise<boolean> {
  const { data, error } = await db
    .from('users')
    .select('username')
    .eq('username', username.toLowerCase())
    .limit(1)
    .single();
  return !error && !!data;
}

export async function getUsernameByEmail(email: string): Promise<string | null> {
  const { data, error } = await db
    .from('users')
    .select('username')
    .ilike('email', email)
    .limit(1)
    .single();
  if (error || !data) return null;
  return (data as { username: string }).username;
}

export async function getUserLinkByUsername(username: string): Promise<BotUserLink | null> {
  const { data, error } = await db
    .from('bot_user_links')
    .select('*')
    .eq('username', username.toLowerCase())
    .single();
  if (error || !data) return null;
  return data as BotUserLink;
}

export async function getUserLinkByAadObjectId(aadObjectId: string): Promise<BotUserLink | null> {
  const { data, error } = await db
    .from('bot_user_links')
    .select('*')
    .eq('aad_object_id', aadObjectId)
    .single();
  if (error || !data) return null;
  return data as BotUserLink;
}

export async function upsertUserLink(params: {
  username: string;
  email: string | null;
  aadObjectId: string | null;
  serviceUrl: string;
  conversationRef: Partial<ConversationReference>;
  tenantId: string | null;
}): Promise<BotUserLink | null> {
  const { data, error } = await db
    .from('bot_user_links')
    .upsert({
      username: params.username.toLowerCase(),
      email: params.email,
      aad_object_id: params.aadObjectId,
      service_url: params.serviceUrl,
      conversation_ref: params.conversationRef,
      tenant_id: params.tenantId,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'username' })
    .select()
    .single();
  if (error) {
    console.error('upsertUserLink error:', error.message);
    return null;
  }
  return data as BotUserLink;
}

export async function deleteUserLinkByUsername(username: string): Promise<boolean> {
  const { error } = await db
    .from('bot_user_links')
    .delete()
    .eq('username', username.toLowerCase());
  return !error;
}

export async function listUserLinks(): Promise<BotUserLink[]> {
  const { data, error } = await db
    .from('bot_user_links')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as BotUserLink[];
}

// ─── Per-ticket followers (reporters without a Gateway account/username) ──────

export async function getFollowersByTicketNumber(ticketNumber: string): Promise<BotTicketFollower[]> {
  const { data, error } = await db
    .from('bot_ticket_followers')
    .select('*')
    .eq('ticket_number', ticketNumber.toUpperCase().trim());
  if (error || !data) return [];
  return data as BotTicketFollower[];
}

export async function upsertTicketFollower(params: {
  ticketNumber: string;
  conversationId: string;
  email: string | null;
  serviceUrl: string;
  conversationRef: Partial<ConversationReference>;
  tenantId: string | null;
}): Promise<BotTicketFollower | null> {
  const { data, error } = await db
    .from('bot_ticket_followers')
    .upsert({
      ticket_number: params.ticketNumber.toUpperCase().trim(),
      conversation_id: params.conversationId,
      email: params.email,
      service_url: params.serviceUrl,
      conversation_ref: params.conversationRef,
      tenant_id: params.tenantId,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'ticket_number,conversation_id' })
    .select()
    .single();
  if (error) {
    console.error('upsertTicketFollower error:', error.message);
    return null;
  }
  return data as BotTicketFollower;
}

export async function deleteTicketFollower(ticketNumber: string, conversationId: string): Promise<boolean> {
  const { error } = await db
    .from('bot_ticket_followers')
    .delete()
    .eq('ticket_number', ticketNumber.toUpperCase().trim())
    .eq('conversation_id', conversationId);
  return !error;
}

function generateRandomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}
