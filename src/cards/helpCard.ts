import { Attachment, CardFactory } from 'botbuilder';

type CardColor = 'default' | 'accent' | 'good' | 'warning' | 'attention' | 'light' | 'dark' | 'subtle';

// ── Primitives ────────────────────────────────────────────────────────────────

function cmdRow(command: string, description: string, color: CardColor) {
  return {
    type:    'Container',
    spacing: 'Small',
    items:   [
      {
        type:     'TextBlock',
        text:     command,
        fontType: 'Monospace',
        weight:   'Bolder',
        size:     'Small',
        color,
        wrap:     true,
        spacing:  'None',
      },
      {
        type:     'TextBlock',
        text:     description,
        size:     'Small',
        isSubtle: true,
        wrap:     true,
        spacing:  'None',
      },
    ],
  };
}

function sectionHeader(icon: string, label: string, color: CardColor) {
  return {
    type:      'TextBlock',
    text:      `${icon}  ${label}`,
    weight:    'Bolder',
    size:      'Small',
    color,
    separator: true,
    spacing:   'Medium',
  };
}

// ── Card ──────────────────────────────────────────────────────────────────────

export function buildHelpCard(): Attachment {
  const card = {
    type:    'AdaptiveCard',
    version: '1.4',
    body:    [
      // ── Header ──────────────────────────────────────────────────────────────
      {
        type:  'Container',
        style: 'emphasis',
        bleed: true,
        items: [
          {
            type:    'ColumnSet',
            columns: [
              {
                type:  'Column',
                width: 'stretch',
                items: [
                  {
                    type:    'TextBlock',
                    text:    'RGMC IT BOT',
                    size:    'ExtraLarge',
                    weight:  'Bolder',
                    spacing: 'None',
                    wrap:    false,
                  },
                  {
                    type:     'TextBlock',
                    text:     '🤖  Command Reference',
                    size:     'Small',
                    isSubtle: true,
                    spacing:  'None',
                  },
                ],
              },
            ],
          },
        ],
      },

      // ── 🟢 General ──────────────────────────────────────────────────────────
      sectionHeader('🟢', 'GENERAL', 'good'),
      cmdRow(
        'vibe check',
        'Check if the bot is alive and responding.',
        'good',
      ),

      // ── 📢 Channel ───────────────────────────────────────────────────────────
      sectionHeader('📢', 'CHANNEL', 'good'),
      cmdRow(
        'subscribe',
        'Subscribe this channel to new issue alerts (no code needed).',
        'good',
      ),
      cmdRow(
        'subscribe all',
        'Subscribe to all ticket events: created, updated, and resolved.',
        'good',
      ),
      cmdRow(
        'subscribe created updated resolved',
        'Subscribe to specific events only — mix and match as needed.',
        'good',
      ),
      cmdRow(
        'subscribe department <DEPT>',
        'Subscribe and only receive tickets filed by or assigned to a specific department.',
        'good',
      ),
      cmdRow(
        'subscribe all department <DEPT>',
        'All events, filtered to a specific department only.',
        'good',
      ),
      cmdRow(
        'subscribe category <CATEGORY>',
        'Subscribe and only receive tickets filed under a specific request category (e.g. Software/Application).',
        'good',
      ),
      cmdRow(
        'subscribe department <DEPT> category <CATEGORY>',
        'Combine department and request category filters — order doesn\'t matter.',
        'good',
      ),
      cmdRow(
        'register <CODE>',
        'Register this channel using an admin-issued code (full setup).',
        'good',
      ),
      cmdRow(
        'unregister',
        'Stop receiving ticket notifications in this channel.',
        'attention',
      ),
      cmdRow(
        'status',
        'Show the current notification configuration for this channel.',
        'good',
      ),
      cmdRow(
        'configure all',
        'Reset filters — receive notifications for all tickets.',
        'good',
      ),
      cmdRow(
        'configure priority high critical',
        'Only receive high/critical priority ticket notifications.',
        'good',
      ),
      cmdRow(
        'configure type incident service_request',
        'Only receive specific ticket type notifications.',
        'good',
      ),

      // ── 📦 PO uploads ─────────────────────────────────────────────────────────
      sectionHeader('📦', 'PO UPLOADS', 'good'),
      cmdRow(
        'subscribe po-all',
        'Subscribe this channel to all PO upload notifications (handoff to BC + buffered).',
        'good',
      ),
      cmdRow(
        'subscribe po-bc',
        'Only notify when at least one order reached Business Central.',
        'good',
      ),
      cmdRow(
        'subscribe po-buffer',
        'Only notify when a PO couldn\'t resolve and was buffered for /reconcile.',
        'good',
      ),
      cmdRow(
        'subscribe po-uploads-today',
        'Daily 6am digest of every PO uploaded since yesterday and its handoff status.',
        'good',
      ),
      cmdRow(
        'unregister po',
        'Stop receiving PO upload notifications in this channel.',
        'attention',
      ),
      cmdRow(
        'status po',
        'Show this channel\'s current PO upload notification settings.',
        'good',
      ),

      // ── 🔔 Personal notifications ────────────────────────────────────────────
      sectionHeader('🔔', 'PERSONAL NOTIFICATIONS (DM ME)', 'good'),
      cmdRow(
        'link',
        'Link your RGMC Gateway account (1:1 chat only) — auto-linked when you add me personally.',
        'good',
      ),
      cmdRow(
        'unlink',
        'Stop getting mention/assignment DMs.',
        'attention',
      ),
      cmdRow(
        'whoami',
        'Check whether your account is linked.',
        'good',
      ),
      cmdRow(
        'subscribe me <username>',
        'Link this 1:1 chat directly to a specific RGMC Gateway username.',
        'good',
      ),

      // ── 🎫 Tickets ───────────────────────────────────────────────────────────
      sectionHeader('🎫', 'TICKETS', 'warning'),
      cmdRow(
        'ticket <NUMBER>',
        'Look up the status of a ticket (e.g. ticket TIM-25021900).',
        'warning',
      ),
      cmdRow(
        'follow <NUMBER>',
        'Get DM\'d here whenever that specific ticket\'s status or assignee changes — for reporters without a Gateway account.',
        'warning',
      ),
      cmdRow(
        'unfollow <NUMBER>',
        'Stop getting updates on that ticket.',
        'attention',
      ),

      // ── 💡 Feature requests ──────────────────────────────────────────────────
      sectionHeader('💡', 'FEATURE REQUESTS', 'warning'),
      cmdRow(
        'feature <system tag> <request> \\ <description>',
        'Creates an IT ticket for a feature request against a system, tagged with who asked.',
        'warning',
      ),

      // ── 🌐 Sites ─────────────────────────────────────────────────────────────
      sectionHeader('🌐', 'SITES', 'accent'),
      cmdRow(
        'gumagana po ba yung <SITE>',
        'Check if a site is up and get its response time.',
        'accent',
      ),
      cmdRow(
        'anong site po yung <SYSTEM>',
        'Get the URL(s) configured for a system.',
        'accent',
      ),

      // ── 💬 AI ────────────────────────────────────────────────────────────────
      sectionHeader('💬', 'AI ASSISTANT', 'attention'),
      cmdRow(
        'ask <QUESTION>',
        'Ask anything IT-related — answered by AI.',
        'attention',
      ),

      // ── Footer ───────────────────────────────────────────────────────────────
      {
        type:     'TextBlock',
        text:     'Tip: question marks at the end of commands are ignored 😉',
        size:     'Small',
        isSubtle: true,
        wrap:     true,
        separator: true,
        spacing:  'Medium',
      },
    ],
    actions: [],
  };

  return CardFactory.adaptiveCard(card);
}
