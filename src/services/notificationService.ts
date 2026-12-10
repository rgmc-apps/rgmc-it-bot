import { CloudAdapter, MessageFactory, TurnContext } from 'botbuilder';
import { getAllSubscriptions, getUserLinkByUsername, getAllPoUploadSubscriptions, getFollowersByTicketNumber } from './supabase';
import { matchesFilters } from './channelService';
import { buildTicketCreatedCard, buildTicketUpdatedCard } from '../cards/ticketCard';
import { buildOutageCard } from '../cards/outageCard';
import { buildMentionCard } from '../cards/mentionCard';
import { buildAssignmentCard } from '../cards/assignmentCard';
import {
  buildBcRetriggerCard, buildPoUploadBatchCard, buildPoUploadUnmatchedCard, buildPoUploadsTodayCard,
} from '../cards/poUploadCard';
import {
  Ticket, TicketChanges, Outage, MentionPayload, AssignmentPayload,
  PoUploadBatchPayload, PoUploadUnmatchedPayload, PoUploadSubscription, BcRetriggerPayload,
  PoUploadsTodayPayload,
} from '../types';
import { config } from '../config';

async function sendToSubscription(
  adapter: CloudAdapter,
  subscription: { conversation_ref: object; service_url: string },
  attachment: ReturnType<typeof buildTicketCreatedCard>
): Promise<void> {
  try {
    await adapter.continueConversationAsync(
      config.botId,
      subscription.conversation_ref as Parameters<typeof adapter.continueConversationAsync>[1],
      async (turnContext: TurnContext) => {
        await turnContext.sendActivity(MessageFactory.attachment(attachment));
      }
    );
  } catch (err) {
    console.error('Failed to send to channel:', (err as Error).message);
  }
}

export async function notifyTicketCreated(ticket: Ticket, adapter: CloudAdapter): Promise<void> {
  const subscriptions = await getAllSubscriptions();
  const card = buildTicketCreatedCard(ticket);

  await Promise.allSettled(
    subscriptions
      .filter((s) => matchesFilters(s, ticket, 'created'))
      .map((s) => sendToSubscription(adapter, s, card))
  );

  await notifyTicketFollowers(ticket, card, adapter);
}

// DMs anyone who `follow <TICKET_NUMBER>`'d this specific ticket (reporters
// without a Gateway username — see bot_ticket_followers) — separate from the
// channel subscriptions above, which are team/department-wide.
async function notifyTicketFollowers(
  ticket: Ticket,
  card: ReturnType<typeof buildTicketCreatedCard>,
  adapter: CloudAdapter
): Promise<void> {
  if (!ticket.ticket_number) return;
  const followers = await getFollowersByTicketNumber(ticket.ticket_number);
  await Promise.allSettled(followers.map((f) => sendToSubscription(adapter, f, card)));
}

export async function notifyTicketUpdated(
  ticket: Ticket,
  changes: TicketChanges,
  adapter: CloudAdapter
): Promise<void> {
  const subscriptions = await getAllSubscriptions();

  const isResolved =
    changes['status']?.to === 'resolved' || changes['status']?.to === 'closed';
  const eventType = isResolved ? 'resolved' : 'updated';

  const card = buildTicketUpdatedCard(ticket, changes);

  await Promise.allSettled(
    subscriptions
      .filter((s) => matchesFilters(s, ticket, eventType))
      .map((s) => sendToSubscription(adapter, s, card))
  );

  await notifyTicketFollowers(ticket, card, adapter);
}

export async function notifyMention(payload: MentionPayload, adapter: CloudAdapter): Promise<void> {
  if (payload.mentioned_username.toLowerCase() === payload.by_username.toLowerCase()) return;
  const link = await getUserLinkByUsername(payload.mentioned_username);
  if (!link) return; // not linked to a personal Teams chat — nothing to send
  const card = buildMentionCard(payload);
  await sendToSubscription(adapter, link, card);
}

export async function notifyAssignment(payload: AssignmentPayload, adapter: CloudAdapter): Promise<void> {
  if (payload.assigned_username.toLowerCase() === payload.assigned_by.toLowerCase()) return;
  const link = await getUserLinkByUsername(payload.assigned_username);
  if (!link) return;
  const card = buildAssignmentCard(payload);
  await sendToSubscription(adapter, link, card);
}

// ── PO upload notifications (rgmc-worker-pool's POUL SO import pipeline) ───────

function matchesPoFilters(
  sub: PoUploadSubscription,
  hasSuccesses: boolean,
  hasErrors: boolean
): boolean {
  if (sub.notify_po_bc && hasSuccesses) return true;
  if (sub.notify_po_buffer && hasErrors) return true;
  return false;
}

export async function notifyPoUploadBatch(payload: PoUploadBatchPayload, adapter: CloudAdapter): Promise<void> {
  const subscriptions = await getAllPoUploadSubscriptions();
  const hasSuccesses = payload.successes.length > 0;
  const hasErrors = payload.errors.length > 0;
  const card = buildPoUploadBatchCard(payload);

  await Promise.allSettled(
    subscriptions
      .filter((s) => matchesPoFilters(s, hasSuccesses, hasErrors))
      .map((s) => sendToSubscription(adapter, s, card))
  );
}

export async function notifyPoUploadUnmatched(payload: PoUploadUnmatchedPayload, adapter: CloudAdapter): Promise<void> {
  if (payload.flagged.length === 0) return;
  const subscriptions = await getAllPoUploadSubscriptions();
  const card = buildPoUploadUnmatchedCard(payload);

  // Unmatched-item orders already reached BC — gate on the same flag as a
  // successful handoff, not notify_po_buffer (these aren't buffer entries).
  await Promise.allSettled(
    subscriptions
      .filter((s) => s.notify_po_bc)
      .map((s) => sendToSubscription(adapter, s, card))
  );
}

export async function notifyBcRetrigger(payload: BcRetriggerPayload, adapter: CloudAdapter): Promise<void> {
  const subscriptions = await getAllPoUploadSubscriptions();
  const card = buildBcRetriggerCard(payload);

  // Same gate as notifyPoUploadUnmatched — this is a BC-outcome notification, not a
  // buffer one (po.unmatched's own precedent for "already reached BC").
  await Promise.allSettled(
    subscriptions
      .filter((s) => s.notify_po_bc)
      .map((s) => sendToSubscription(adapter, s, card))
  );
}

export async function notifyPoUploadsToday(payload: PoUploadsTodayPayload, adapter: CloudAdapter): Promise<void> {
  const subscriptions = await getAllPoUploadSubscriptions();
  const card = buildPoUploadsTodayCard(payload);

  // Separate flag from notify_po_bc/notify_po_buffer — this is a once-a-day digest,
  // not a per-run batch outcome, so a channel subscribed to po-bc/po-buffer alone
  // shouldn't also get woken up by it every morning.
  await Promise.allSettled(
    subscriptions
      .filter((s) => s.notify_po_uploads_today)
      .map((s) => sendToSubscription(adapter, s, card))
  );
}

export async function notifyOutageDetected(
  outage: Outage,
  issueCount: number,
  adapter: CloudAdapter
): Promise<void> {
  const subscriptions = await getAllSubscriptions();
  const card = buildOutageCard(outage, issueCount);

  // Send to all subscriptions that have outage notifications (notify_created serves as the general flag)
  await Promise.allSettled(
    subscriptions
      .filter((s) => s.notify_created)
      .map((s) => sendToSubscription(adapter, s, card))
  );
}
