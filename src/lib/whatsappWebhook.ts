import { PassengerRegistration } from '../types';

const WHATSAPP_URL_STORAGE_KEY = 'yatra_whatsapp_webhook_url_v1';
const WHATSAPP_KEY_STORAGE_KEY = 'yatra_whatsapp_webhook_key_v1';
const WHATSAPP_AUTO_REG_STORAGE_KEY = 'yatra_whatsapp_auto_register_v1';

export interface WhatsAppWebhookConfig {
  endpointUrl: string;
  apiKey: string;
  autoSendOnRegister: boolean;
}

export interface WhatsAppSendResult {
  ok: boolean;
  status?: number;
  error?: string;
}

export function getWhatsAppWebhookConfig(): WhatsAppWebhookConfig {
  const envUrl = (import.meta.env.VITE_WHATSAPP_WEBHOOK_URL as string | undefined) || '';
  const envKey = (import.meta.env.VITE_WHATSAPP_API_KEY as string | undefined) || '';

  if (typeof window === 'undefined') {
    return {
      endpointUrl: envUrl || 'http://localhost:3000/api/webhook/send',
      apiKey: envKey,
      autoSendOnRegister: false,
    };
  }

  return {
    endpointUrl:
      localStorage.getItem(WHATSAPP_URL_STORAGE_KEY) ||
      envUrl ||
      'http://localhost:3000/api/webhook/send',
    apiKey: localStorage.getItem(WHATSAPP_KEY_STORAGE_KEY) ?? envKey,
    autoSendOnRegister: localStorage.getItem(WHATSAPP_AUTO_REG_STORAGE_KEY) === 'true',
  };
}

export function setWhatsAppWebhookConfig(config: WhatsAppWebhookConfig): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(WHATSAPP_URL_STORAGE_KEY, config.endpointUrl.trim());
  localStorage.setItem(WHATSAPP_KEY_STORAGE_KEY, config.apiKey.trim());
  localStorage.setItem(WHATSAPP_AUTO_REG_STORAGE_KEY, String(config.autoSendOnRegister));
}

export function isWhatsAppWebhookConfigured(): boolean {
  const cfg = getWhatsAppWebhookConfig();
  return Boolean(cfg.endpointUrl.trim() && cfg.apiKey.trim());
}

/**
 * Formats a phone number to clean digits (e.g. 10-digit Indian mobile "9563786224")
 * matching the external WhatsApp webhook API format.
 */
export function normalizePhoneForWebhook(rawPhone?: string): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function buildRegistrationConfirmationMessage(reg: PassengerRegistration): string {
  const dueLine =
    reg.dueAmount > 0
      ? `Pending Due: ₹${reg.dueAmount.toLocaleString('en-IN')}`
      : 'Payment Status: Fully Paid ✅';

  return (
    `Hare Krishna ${reg.fullName}! 🙏\n\n` +
    `Thank you for registering for *${reg.tourName}* (ISKCON Durgapur Yatra).\n` +
    `• Pass / Reg No: *${reg.registrationNumber}*\n` +
    `• Paid: ₹${reg.paidAmount.toLocaleString('en-IN')}\n` +
    `• ${dueLine}\n\n` +
    `Please keep your Reg No safe for boarding & luggage tags.`
  );
}

export function buildPilgrimPassSummaryMessage(reg: PassengerRegistration): string {
  const lines = [
    `Hare Krishna ${reg.fullName}! 🙏`,
    `Here are your *${reg.tourName}* details:`,
    `• Reg No: *${reg.registrationNumber}*`,
  ];
  if (reg.leaderName) lines.push(`• Group Leader: ${reg.leaderName}`);
  if (reg.vehicleName || reg.seatNumber) {
    lines.push(
      `• Seat: ${[reg.vehicleName, reg.seatNumber].filter(Boolean).join(' — ')}`
    );
  }
  if (reg.roomNumber) lines.push(`• Room: ${reg.roomNumber}`);
  if (reg.dueAmount > 0) {
    lines.push(`• Balance Due: ₹${reg.dueAmount.toLocaleString('en-IN')}`);
  }
  lines.push(`\nISKCON Durgapur Yatra Team`);
  return lines.join('\n');
}

export async function sendWhatsAppWebhookMessage(params: {
  phone: string;
  name: string;
  message: string;
  configOverride?: Partial<WhatsAppWebhookConfig>;
}): Promise<WhatsAppSendResult> {
  const stored = getWhatsAppWebhookConfig();
  const endpointUrl = (params.configOverride?.endpointUrl ?? stored.endpointUrl).trim();
  const apiKey = (params.configOverride?.apiKey ?? stored.apiKey).trim();

  if (!endpointUrl) {
    return { ok: false, error: 'Webhook Endpoint URL is missing.' };
  }
  if (!apiKey) {
    return { ok: false, error: 'Webhook API Key (x-api-key) is missing.' };
  }

  const normalizedPhone = normalizePhoneForWebhook(params.phone);
  if (!normalizedPhone || normalizedPhone.length < 10) {
    return { ok: false, error: `Invalid phone number: "${params.phone}"` };
  }

  // Personalize {name} placeholder if present
  const finalMessage = params.message.replace(/\{name\}/gi, params.name || 'Devotee');

  try {
    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
      },
      body: JSON.stringify({
        phone: normalizedPhone,
        name: params.name || 'Devotee',
        message: finalMessage,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return {
        ok: false,
        status: response.status,
        error: errText || `HTTP ${response.status} ${response.statusText}`,
      };
    }

    return { ok: true, status: response.status };
  } catch (err) {
    const isHttpsPage =
      typeof window !== 'undefined' && window.location.protocol === 'https:';
    const isHttpLocalhost = endpointUrl.startsWith('http://localhost') || endpointUrl.startsWith('http://127.0.0.1');

    if (isHttpsPage && isHttpLocalhost) {
      return {
        ok: false,
        error:
          'Browser blocked http://localhost from HTTPS site (Mixed Content/CORS). Expose your local API via HTTPS (e.g. Cloudflare Tunnel / ngrok) and paste that HTTPS URL here.',
      };
    }

    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network/CORS error calling WhatsApp webhook',
    };
  }
}

export async function sendBulkWhatsAppWebhook(
  pilgrims: PassengerRegistration[],
  messageTemplate: string,
  onProgress?: (progress: { current: number; total: number; sent: number; failed: number }) => void
): Promise<{ sent: number; failed: number; lastError?: string }> {
  let sent = 0;
  let failed = 0;
  let lastError: string | undefined;

  for (let i = 0; i < pilgrims.length; i++) {
    const p = pilgrims[i];
    const targetPhone = p.whatsappNumber || p.phoneNumber;
    const res = await sendWhatsAppWebhookMessage({
      phone: targetPhone,
      name: p.fullName,
      message: messageTemplate,
    });

    if (res.ok) {
      sent++;
    } else {
      failed++;
      lastError = res.error;
    }

    onProgress?.({ current: i + 1, total: pilgrims.length, sent, failed });

    if (i < pilgrims.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }

  return { sent, failed, lastError };
}
