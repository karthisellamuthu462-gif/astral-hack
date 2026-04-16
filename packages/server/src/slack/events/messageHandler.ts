import { slackApp } from '../../config/slack';
import { env } from '../../config/env';
import { queryService } from '../../services/QueryService';
import { buildIntakeBlock } from '../blocks/intakeBlock';

export function registerMessageHandler() {
  slackApp.message(async ({ message, say }) => {
    // Only handle messages in the query channel
    if (message.channel !== env.QUERY_CHANNEL_ID) return;

    // Ignore bot messages, thread replies, and message changes
    if (
      message.subtype ||
      (message as any).bot_id ||
      (message as any).thread_ts
    ) {
      return;
    }

    const msg = message as any;
    const userId = msg.user;
    const text = msg.text || '';
    const ts = msg.ts;

    console.log(`[Query] New from <@${userId}>: ${text.substring(0, 80)}`);

    // Create the query record
    const q = await queryService.createQuery({
      slack_channel_id: message.channel,
      slack_thread_ts: ts,
      slack_message_ts: ts,
      requester_id: userId,
      description: text,
    });

    // Reply in thread with intake form
    const blocks = buildIntakeBlock(q.query_uid, q.id);

    await say({
      thread_ts: ts,
      text: `${q.query_uid} — New query received. Please fill in the details below.`,
      blocks,
    });
  });
}
