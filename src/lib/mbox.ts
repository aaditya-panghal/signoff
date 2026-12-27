import { isKnownAccountDomain, resolveServiceInfo } from '../data/services';
import type { DiscoveredService, ScanProgress, ServiceCategory } from '../types';

const CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB chunks for responsive streaming

const MULTI_PART_TLDS = new Set([
  'co.uk',
  'org.uk',
  'ac.uk',
  'com.au',
  'net.au',
  'co.in',
  'com.br',
  'co.jp',
  'co.za',
]);

const PERSONAL_MAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
]);

const LOGIN_SUBJECT_RE =
  /\b(welcome|verify|verification|confirm your|activate|account created|thanks for signing up|getting started|new login|sign[- ]?in|password|reset your|two[- ]?factor|2fa|otp|security alert|receipt|invoice|order confirmation|your .* account)\b/i;

const JUNK_SUBJECT_RE =
  /\b(unsubscribe|sale|%\s*off|promo|promotion|discount|limited time|flash sale|exclusive offer|black friday|cyber monday|newsletter|weekly digest|daily digest|deal|deals|coupon|clearance|sponsored|webinar|free trial ends)\b/i;

export function getRootDomain(hostname: string): string {
  const clean = hostname.toLowerCase().trim().replace(/\.$/, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const lastTwo = parts.slice(-2).join('.');
  if (MULTI_PART_TLDS.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return lastTwo;
}

function extractEmailAddress(fromHeader: string): string | null {
  const bracket = fromHeader.match(/<([^>\s]+@[^>\s]+)>/);
  if (bracket?.[1]) return bracket[1].toLowerCase().trim();
  const bare = fromHeader.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  return bare?.[1] ? bare[1].toLowerCase().trim() : null;
}

function decodeMimeWords(input: string): string {
  return input.replace(/=\?([^?]+)\?([BQ])\?([^?]*)\?=/gi, (_, charset, enc, text) => {
    try {
      if (enc.toUpperCase() === 'B') {
        const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
        return new TextDecoder(charset).decode(bytes);
      }
      const qp = text.replace(/_/g, ' ').replace(/=([0-9A-F]{2})/gi, (_m: string, hex: string) =>
        String.fromCharCode(parseInt(hex, 16))
      );
      return qp;
    } catch {
      return text;
    }
  });
}

function parseListUnsubscribe(headerVal: string): { url?: string; mailto?: string } {
  if (!headerVal) return {};
  const matches = [...headerVal.matchAll(/<([^>]+)>/g)].map((m) => m[1].trim());
  let url: string | undefined;
  let mailto: string | undefined;
  for (const item of matches) {
    if (item.startsWith('http://') || item.startsWith('https://')) {
      if (!url) url = item;
    } else if (item.startsWith('mailto:')) {
      if (!mailto) mailto = item;
    }
  }
  return { url, mailto };
}

interface ParsedHeaders {
  fromEmail: string;
  domain: string;
  subject: string;
  dateMs: number;
  gmailLabels: string;
  listUnsub: string;
  listUnsubPost: string;
  precedence: string;
}

function parseMessageHeaders(rawMessage: string): ParsedHeaders | null {
  // Find end of header block (first blank line)
  const sepIdx = rawMessage.search(/\r?\n\r?\n/);
  const headerBlock = sepIdx === -1 ? rawMessage.slice(0, 8192) : rawMessage.slice(0, sepIdx);

  // Unfold RFC 2822 headers
  const unfolded = headerBlock.replace(/\r?\n[ \t]+/g, ' ');
  const lines = unfolded.split(/\r?\n/);

  let fromRaw = '';
  let subjectRaw = '';
  let dateRaw = '';
  let gmailLabels = '';
  let listUnsub = '';
  let listUnsubPost = '';
  let precedence = '';

  for (const line of lines) {
    const colon = line.indexOf(':');
    if (colon <= 0) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();

    if (key === 'from') fromRaw = val;
    else if (key === 'subject') subjectRaw = val;
    else if (key === 'date') dateRaw = val;
    else if (key === 'x-gmail-labels') gmailLabels = val.toLowerCase();
    else if (key === 'list-unsubscribe') listUnsub = val;
    else if (key === 'list-unsubscribe-post') listUnsubPost = val;
    else if (key === 'precedence') precedence = val.toLowerCase();
  }

  const fromEmail = extractEmailAddress(fromRaw);
  if (!fromEmail) return null;

  const atIdx = fromEmail.indexOf('@');
  if (atIdx === -1) return null;
  const rawDomain = fromEmail.slice(atIdx + 1);
  if (rawDomain.includes('mailer-daemon') || fromEmail.startsWith('mailer-daemon@')) return null;

  const domain = getRootDomain(rawDomain);
  if (!domain || PERSONAL_MAIL_DOMAINS.has(domain)) return null;

  const parsedDate = dateRaw ? Date.parse(dateRaw) : NaN;
  const dateMs = Number.isFinite(parsedDate) ? parsedDate : Date.now();

  return {
    fromEmail,
    domain,
    subject: decodeMimeWords(subjectRaw),
    dateMs,
    gmailLabels,
    listUnsub,
    listUnsubPost,
    precedence,
  };
}

function classifyMessage(h: ParsedHeaders): ServiceCategory | null {
  const isSpamOrPromoLabel =
    h.gmailLabels.includes('spam') ||
    h.gmailLabels.includes('promotions') ||
    h.gmailLabels.includes('category promotions');

  const isLoginSubject = LOGIN_SUBJECT_RE.test(h.subject);
  const isJunkSubject = JUNK_SUBJECT_RE.test(h.subject);
  const hasUnsub = Boolean(h.listUnsub);
  const isBulk = h.precedence === 'bulk' || h.precedence === 'list';
  const knownAccount = isKnownAccountDomain(h.domain);

  // Strong login / account creation signals win unless it's explicitly marked Spam
  if (!h.gmailLabels.includes('spam') && (isLoginSubject || (knownAccount && !isSpamOrPromoLabel && !isJunkSubject))) {
    return 'login';
  }

  // Ads, promos, spam, newsletters
  if (isSpamOrPromoLabel || isJunkSubject || hasUnsub || isBulk) {
    return 'junk';
  }

  // Known account domain even with a generic subject
  if (knownAccount) {
    return 'login';
  }

  return null;
}

export async function scanMboxFile(
  file: File,
  signal: AbortSignal,
  onProgress: (progress: ScanProgress, services: DiscoveredService[]) => void
): Promise<DiscoveredService[]> {
  const totalBytes = file.size;
  let offset = 0;
  let leftover = '';
  let emailsParsed = 0;

  const serviceMap = new Map<string, DiscoveredService>();
  let lastEmitAt = 0;

  const processMessage = (rawMsg: string) => {
    emailsParsed += 1;
    const headers = parseMessageHeaders(rawMsg);
    if (!headers) return;

    const category = classifyMessage(headers);
    if (!category) return;

    const key = `${category}:${headers.domain}`;
    const existing = serviceMap.get(key);
    const { url: unsubUrl, mailto: unsubMailto } = parseListUnsubscribe(headers.listUnsub);
    const oneClick = /List-Unsubscribe=One-Click/i.test(headers.listUnsubPost);

    if (!existing) {
      const info = resolveServiceInfo(headers.domain, category);
      serviceMap.set(key, {
        id: key,
        domain: headers.domain,
        name: info.name,
        description: info.description,
        category,
        firstSeen: headers.dateMs,
        lastSeen: headers.dateMs,
        emailCount: 1,
        senderEmails: [headers.fromEmail],
        deleteUrl: info.deleteUrl,
        difficulty: info.difficulty,
        deleteNotes: info.deleteNotes,
        consequence: info.consequence,
        unsubscribeUrl: unsubUrl,
        unsubscribeMailto: unsubMailto,
        oneClickUnsubscribe: oneClick,
        status: 'active',
      });
    } else {
      existing.emailCount += 1;
      if (headers.dateMs < existing.firstSeen) existing.firstSeen = headers.dateMs;
      if (headers.dateMs > existing.lastSeen) existing.lastSeen = headers.dateMs;
      if (!existing.senderEmails.includes(headers.fromEmail) && existing.senderEmails.length < 10) {
        existing.senderEmails.push(headers.fromEmail);
      }
      if (!existing.unsubscribeUrl && unsubUrl) existing.unsubscribeUrl = unsubUrl;
      if (!existing.unsubscribeMailto && unsubMailto) existing.unsubscribeMailto = unsubMailto;
      if (oneClick) existing.oneClickUnsubscribe = true;
    }
  };

  const emit = (isComplete: boolean) => {
    const list = Array.from(serviceMap.values()).sort((a, b) => {
      if (a.category !== b.category) return a.category === 'login' ? -1 : 1;
      return b.lastSeen - a.lastSeen;
    });
    onProgress(
      {
        bytesRead: offset,
        totalBytes,
        emailsParsed,
        isScanning: !isComplete,
        isComplete,
        fileName: file.name,
      },
      list
    );
  };

  while (offset < totalBytes) {
    if (signal.aborted) {
      throw new DOMException('Scan aborted', 'AbortError');
    }

    const end = Math.min(offset + CHUNK_SIZE, totalBytes);
    const chunkText = await file.slice(offset, end).text();
    offset = end;

    const combined = leftover + chunkText;
    // Standard mbox message boundary: "\nFrom " (or "\r\nFrom ")
    const parts = combined.split(/\r?\nFrom /);

    // Keep the last partial message for the next chunk
    leftover = parts.pop() || '';

    for (const part of parts) {
      if (part.trim().length > 0) {
        processMessage(part);
      }
    }

    const now = performance.now();
    if (now - lastEmitAt > 120) {
      lastEmitAt = now;
      emit(false);
      // Yield to browser paint loop
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  if (leftover.trim().length > 0) {
    processMessage(leftover);
  }

  emit(true);
  return Array.from(serviceMap.values());
}

export function buildGmailSearchUrl(senderEmails: string[]): string {
  const unique = Array.from(new Set(senderEmails.map((e) => e.trim()).filter(Boolean)));
  if (unique.length === 0) return 'https://mail.google.com/mail/u/0/#inbox';
  // Cap at 35 addresses per query so the URL stays well within browser limits
  const slice = unique.slice(0, 35);
  const query = `from:(${slice.join(' OR ')})`;
  return `https://mail.google.com/mail/u/0/#search/${encodeURIComponent(query)}`;
}

export function generateDemoMboxFile(): File {
  const samples = [
    `From noreply@spotify.com Mon Jan 15 10:20:00 2024\r\nFrom: Spotify <no-reply@spotify.com>\r\nSubject: Welcome to Spotify! Confirm your email\r\nDate: Mon, 15 Jan 2024 10:20:00 +0000\r\nX-Gmail-Labels: Inbox,Category Updates\r\n\r\nWelcome!\r\n`,
    `From noreply@github.com Wed Mar 08 14:10:00 2023\r\nFrom: GitHub <noreply@github.com>\r\nSubject: [GitHub] Please verify your email address\r\nDate: Wed, 08 Mar 2023 14:10:00 +0000\r\nX-Gmail-Labels: Inbox\r\n\r\nVerify.\r\n`,
    `From info@netflix.com Fri Nov 12 18:05:00 2021\r\nFrom: Netflix <info@account.netflix.com>\r\nSubject: Your Netflix account has been created\r\nDate: Fri, 12 Nov 2021 18:05:00 +0000\r\nX-Gmail-Labels: Inbox,Category Updates\r\n\r\nEnjoy.\r\n`,
    `From notify@discord.com Tue Jul 04 09:30:00 2023\r\nFrom: Discord <noreply@discord.com>\r\nSubject: Verify Email Address for Discord\r\nDate: Tue, 04 Jul 2023 09:30:00 +0000\r\n\r\nVerify.\r\n`,
    `From team@notion.so Thu May 18 11:45:00 2023\r\nFrom: Notion <notify@mail.notion.so>\r\nSubject: Your Notion login code is 492810\r\nDate: Thu, 18 May 2023 11:45:00 +0000\r\n\r\nCode.\r\n`,
    `From deals@shein.com Sat Oct 19 08:00:00 2024\r\nFrom: SHEIN <deals@mail.shein.com>\r\nSubject: FLASH SALE: 70% OFF Everything Today Only!\r\nDate: Sat, 19 Oct 2024 08:00:00 +0000\r\nX-Gmail-Labels: Category Promotions\r\nList-Unsubscribe: <https://shein.com/unsubscribe>\r\nList-Unsubscribe-Post: List-Unsubscribe=One-Click\r\n\r\nShop now.\r\n`,
    `From promo@temu.com Sun Nov 03 12:15:00 2024\r\nFrom: Temu <promo@em.temu.com>\r\nSubject: Exclusive offer: Claim your $100 coupon bundle\r\nDate: Sun, 03 Nov 2024 12:15:00 +0000\r\nX-Gmail-Labels: Category Promotions\r\nList-Unsubscribe: <https://temu.com/unsubscribe>\r\n\r\nDeals.\r\n`,
    `From digest@morningbrew.com Mon Dec 02 06:00:00 2024\r\nFrom: Morning Brew <crew@morningbrew.com>\r\nSubject: Daily Digest: Markets rally ahead of holiday week\r\nDate: Mon, 02 Dec 2024 06:00:00 +0000\r\nPrecedence: bulk\r\nList-Unsubscribe: <https://morningbrew.com/unsubscribe>\r\n\r\nNews.\r\n`,
    `From spam@mystery-crypto-airdrop.xyz Tue Dec 10 03:22:00 2024\r\nFrom: Crypto Rewards <claim@mystery-crypto-airdrop.xyz>\r\nSubject: Limited time: Claim your free reward now\r\nDate: Tue, 10 Dec 2024 03:22:00 +0000\r\nX-Gmail-Labels: Spam\r\n\r\nSpam.\r\n`,
  ];
  return new File([samples.join('\n')], 'demo-takeout.mbox', { type: 'application/mbox' });
}
