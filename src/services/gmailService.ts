import { getGmailAccessToken } from '../lib/firebase';

export interface GmailSummaryItem {
  id: string;
  threadId: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
}

function encodeBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function isGmailConnected(): boolean {
  return Boolean(getGmailAccessToken());
}

export async function listGmailMessages(maxResults = 6): Promise<GmailSummaryItem[]> {
  const token = getGmailAccessToken();
  if (!token) {
    throw new Error('Sign in with Google to see your Gmail messages.');
  }

  const listRes = await fetch(
    `https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=${maxResults}`,
    {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }
  );

  if (!listRes.ok) {
    if (listRes.status === 401 || listRes.status === 403) {
      throw new Error('Gmail permission expired. Please click Sign in with Google again.');
    }
    throw new Error(`Could not load Gmail messages (${listRes.status}).`);
  }

  const listData = (await listRes.json()) as { messages?: Array<{ id: string; threadId: string }> };
  const refs = listData.messages || [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.slice(0, maxResults).map(async (ref) => {
      const msgRes = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      if (!msgRes.ok) return null;
      const msgJson = (await msgRes.json()) as {
        id: string;
        threadId: string;
        snippet?: string;
        payload?: { headers?: Array<{ name: string; value: string }> };
      };
      const headers = msgJson.payload?.headers || [];
      const pick = (name: string) =>
        headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

      return {
        id: msgJson.id,
        threadId: msgJson.threadId,
        from: pick('From') || 'Unknown sender',
        subject: pick('Subject') || '(No subject)',
        date: pick('Date') || '',
        snippet: msgJson.snippet || ''
      } satisfies GmailSummaryItem;
    })
  );

  return details.filter((item): item is GmailSummaryItem => item !== null);
}

export async function sendGmailEmail(params: {
  to: string;
  subject: string;
  body: string;
}): Promise<{ id: string }> {
  const token = getGmailAccessToken();
  if (!token) {
    throw new Error('Sign in with Google first to send email reminders.');
  }

  const safeTo = params.to.replace(/[\r\n]/g, '').trim();
  const safeSubject = params.subject.replace(/[\r\n]/g, ' ').trim();
  const safeBody = params.body.trim();

  if (!safeTo || !safeSubject || !safeBody) {
    throw new Error('Please fill recipient email, subject, and message.');
  }

  const mimeMessage = [
    `To: ${safeTo}`,
    `Subject: ${safeSubject}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'MIME-Version: 1.0',
    '',
    safeBody
  ].join('\r\n');

  const raw = encodeBase64Url(mimeMessage);

  const sendRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw })
  });

  if (!sendRes.ok) {
    if (sendRes.status === 401 || sendRes.status === 403) {
      throw new Error('Gmail permission expired. Please click Sign in with Google again.');
    }
    const errText = await sendRes.text();
    throw new Error(`Could not send email (${sendRes.status}): ${errText.slice(0, 120)}`);
  }

  const data = (await sendRes.json()) as { id: string };
  return data;
}
