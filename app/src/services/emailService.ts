// Client-side service for dispatching Resend template emails via Supabase Edge Function
import { supabase } from '../lib/supabase';
import type { NewsletterSubscriber } from '../types';
import { logActivity } from './contentService';

export type ResendTemplateAlias = 'admin-notification' | 'newsletter-dispatch';

export interface SendEmailPayload {
  to: string | string[];
  templateId: ResendTemplateAlias | string;
  variables: Record<string, string | number>;
  subject?: string;
  from?: string;
  replyTo?: string;
  useSandboxSender?: boolean;
  mode?: 'single' | 'batch';
  idempotencyKey?: string;
}

export interface EmailSendResult {
  ok: boolean;
  id?: string;
  ids?: string[];
  templateId: string;
  from: string;
  recipientCount: number;
  sentBy?: string;
}

/**
 * Fetches active newsletter subscribers from Supabase for admin email dispatches.
 */
export async function getNewsletterSubscribers(): Promise<NewsletterSubscriber[]> {
  const { data, error } = await supabase
    .from('newsletter_subscribers')
    .select('id, email, subscribed_at, is_active')
    .order('subscribed_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load newsletter subscribers.');
  }

  return (data ?? []) as NewsletterSubscriber[];
}

/**
 * Sends a Resend template email securely through the `send-email` Supabase Edge Function.
 */
export async function sendAdminEmail(payload: SendEmailPayload): Promise<EmailSendResult> {
  const idempotencyKey = payload.idempotencyKey || crypto.randomUUID();

  const { data, error } = await supabase.functions.invoke<EmailSendResult & { error?: string }>('send-email', {
    body: {
      ...payload,
      idempotencyKey,
    },
    headers: {
      'x-idempotency-key': idempotencyKey,
    },
  });

  if (error) {
    throw new Error(
      error.message ||
        'Edge Function send-email failed. Ensure send-email is deployed and you are signed in with Supabase Auth.'
    );
  }

  if (!data || !data.ok) {
    throw new Error(data?.error || 'Resend email dispatch failed.');
  }

  await logActivity({
    action_type: 'published',
    entity_type: 'settings',
    entity_title: payload.subject || `Email (${payload.templateId})`,
    entity_id: data.id || data.ids?.[0],
    details: `Dispatched to ${data.recipientCount} recipient(s) via Resend`,
    status: 'sent',
  });

  return data;
}
