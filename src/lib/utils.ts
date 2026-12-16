import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTimestamp(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function downloadFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportToCsv(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown) => {
    const str = Array.isArray(val) ? val.join('; ') : String(val ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => escape(r[h])).join(','))].join('\n');
  downloadFile(filename, csv, 'text/csv;charset=utf-8');
}

export interface ParsedMessageInput {
  speaker: string;
  original_text: string;
  message_timestamp: string;
}

/**
 * Parse pasted conversation text, CSV, JSON, or TXT chat exports while preserving exact original text.
 */
export function parseConversationInput(raw: string, format: 'auto' | 'csv' | 'json' | 'txt' = 'auto'): ParsedMessageInput[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const now = new Date().toISOString();

  // JSON format
  if (format === 'json' || (format === 'auto' && (trimmed.startsWith('[') || trimmed.startsWith('{')))) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed) ? parsed : parsed.messages || [];
      if (Array.isArray(arr)) {
        return arr
          .map((item) => ({
            speaker: String(item.speaker || item.author || item.user || 'Speaker').trim(),
            original_text: String(item.original_text || item.text || item.message || '').trim(),
            message_timestamp: String(item.timestamp || item.message_timestamp || now),
          }))
          .filter((m) => m.original_text.length > 0);
      }
    } catch {
      // fall through to line parser
    }
  }

  // CSV format
  if (format === 'csv' || (format === 'auto' && trimmed.split('\n')[0].toLowerCase().includes('speaker') && trimmed.includes(','))) {
    const lines = trimmed.split(/\r?\n/).filter(Boolean);
    const header = lines[0].toLowerCase().split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
    const spkIdx = header.findIndex((h) => h.includes('speaker') || h.includes('author') || h.includes('user'));
    const txtIdx = header.findIndex((h) => h.includes('text') || h.includes('message') || h.includes('body'));
    const tsIdx = header.findIndex((h) => h.includes('time') || h.includes('date'));
    if (spkIdx !== -1 && txtIdx !== -1) {
      return lines.slice(1).map((line) => {
        const cols = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
        const clean = (i: number) => (cols[i] || '').replace(/^"|"$/g, '').replace(/""/g, '"').trim();
        return {
          speaker: clean(spkIdx) || 'Speaker',
          original_text: clean(txtIdx),
          message_timestamp: tsIdx !== -1 && clean(tsIdx) ? clean(tsIdx) : now,
        };
      }).filter((m) => m.original_text.length > 0);
    }
  }

  // Line-by-line TXT / WhatsApp / Slack-like format: "[timestamp] Speaker: message" or "Speaker: message"
  return trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const tsMatch = line.match(/^\[([^\]]+)\]\s*(.+)$/);
      const ts = tsMatch ? tsMatch[1] : now;
      const body = tsMatch ? tsMatch[2] : line;
      const colonIdx = body.indexOf(':');
      if (colonIdx > 0 && colonIdx < 28) {
        return {
          speaker: body.slice(0, colonIdx).trim(),
          original_text: body.slice(colonIdx + 1).trim(),
          message_timestamp: ts,
        };
      }
      return {
        speaker: 'Speaker',
        original_text: body,
        message_timestamp: ts,
      };
    })
    .filter((m) => m.original_text.length > 0);
}
