import { COMPANY, type QuoteCategory } from './content';

export interface RFQData {
  name: string;
  company: string;
  email: string;
  category: QuoteCategory | '';
  requirements: string;
}

export interface RFQLabels {
  name: string;
  company: string;
  email: string;
  category: string;
  requirements: string;
}

export type RFQResult = 'sent' | 'mailto';

const ENDPOINT = import.meta.env.VITE_RFQ_ENDPOINT?.trim() || '';
const ACCESS_KEY = import.meta.env.VITE_RFQ_ACCESS_KEY?.trim() || '';
const TIMEOUT_MS = 15_000;

export const hasEndpoint = ENDPOINT !== '';

export function makeReference() {
  const d = new Date();
  const ym = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}`;
  return `RFQ-${ym}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function buildMailto(data: RFQData, reference: string, categoryTitle: string, l: RFQLabels) {
  const subject = `${reference} — ${categoryTitle}`;
  const body = `${l.name}: ${data.name}\n${l.company}: ${data.company}\n${l.email}: ${data.email}\n${l.category}: ${categoryTitle}\n\n${l.requirements}:\n${data.requirements}`;
  return `${COMPANY.emailHref}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Sends the RFQ. With VITE_RFQ_ENDPOINT set it POSTs JSON and throws on any
 * non-2xx response, network failure or timeout. Without it, it hands the
 * request to the visitor's email app instead.
 */
export async function submitRFQ(
  data: RFQData,
  reference: string,
  categoryTitle: string,
  labels: RFQLabels,
): Promise<RFQResult> {
  if (!ENDPOINT) {
    window.location.href = buildMailto(data, reference, categoryTitle, labels);
    return 'mailto';
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        ...(ACCESS_KEY ? { access_key: ACCESS_KEY } : {}),
        subject: `${reference} — ${categoryTitle}`,
        _subject: `${reference} — ${categoryTitle}`,
        reference,
        name: data.name.trim(),
        company: data.company.trim(),
        email: data.email.trim(),
        _replyto: data.email.trim(),
        category: data.category,
        category_title: categoryTitle,
        requirements: data.requirements.trim(),
        language: document.documentElement.lang,
        page: window.location.href,
      }),
    });
    if (!res.ok) throw new Error(`RFQ endpoint responded ${res.status}`);
    return 'sent';
  } finally {
    window.clearTimeout(timer);
  }
}
