import { getEnv } from '../config/env.js';
import { logger } from './logger.js';

export type ClickAlertPayload = {
  recipientRef: string | null;
  destinationKey: string;
  linkLabel: string | null;
  isFirstClick: boolean;
  clickedAt: Date;
  requestId: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatIstTime(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);
}

export async function sendClickAlert(payload: ClickAlertPayload): Promise<void> {
  const env = getEnv();
  const botToken = env.TELEGRAM_BOT_TOKEN;
  const chatId = env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) return;

  const lead = escapeHtml(payload.recipientRef ?? 'Direct / Untracked');
  const button = escapeHtml(payload.linkLabel || payload.destinationKey);
  const clickType = payload.isFirstClick ? 'First Click' : 'Repeat Click';
  const timeIst = escapeHtml(formatIstTime(payload.clickedAt));

  const text = [
    '<b>🔥 Hot Lead Clicked!</b>',
    '',
    `<b>Lead:</b> <code>${lead}</code>`,
    `<b>Link:</b> ${button}`,
    `<b>Type:</b> ${clickType}`,
    `<b>Time:</b> ${timeIst} IST`,
  ].join('\n');

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(2500),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      logger.error('Telegram alert failed', {
        requestId: payload.requestId,
        status: res.status,
        response: errText.slice(0, 200),
      });
    }
  } catch (error) {
    logger.error('Telegram alert request error', {
      requestId: payload.requestId,
      errorName: error instanceof Error ? error.name : 'UnknownError',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}
