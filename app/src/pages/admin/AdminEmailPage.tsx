import React, { useEffect, useMemo, useState } from 'react';
import {
  Send,
  Users,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Search,
  RefreshCw,
} from 'lucide-react';
import { AdminPageHero } from '../../components/admin/AdminPrimitives';
import { cn } from '../../lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import type { NewsletterSubscriber } from '../../types';
import {
  getNewsletterSubscribers,
  sendAdminEmail,
  type EmailSendResult,
} from '../../services/emailService';

type ActiveTab = 'notification' | 'newsletter';

export default function AdminEmailPage() {
  const { session, user } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<ActiveTab>('notification');
  const [sending, setSending] = useState(false);
  const [lastResult, setLastResult] = useState<EmailSendResult | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [useSandboxSender, setUseSandboxSender] = useState(false);

  // Admin Notification form state (matches `admin-notification` template variables)
  const [toEmail, setToEmail] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [subject, setSubject] = useState('BIG X SPORTS 360 Admin Panel Update');
  const [heading, setHeading] = useState('Resend Email Delivery Ready');
  const [message, setMessage] = useState(
    'This notification was dispatched securely from the BIG X SPORTS 360 Admin Panel via Supabase Edge Functions and Resend.'
  );
  const [ctaText, setCtaText] = useState('Open BIG X SPORTS 360');
  const [ctaUrl, setCtaUrl] = useState('https://www.bigxsports360.com');
  const [sentBy, setSentBy] = useState(user?.email || 'BIG X SPORTS 360 Admin Desk');

  // Newsletter subscribers & dispatch state (matches `newsletter-dispatch` template variables)
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [loadingSubscribers, setLoadingSubscribers] = useState(false);
  const [subscriberSearch, setSubscriberSearch] = useState('');
  const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
  const [digestSubject, setDigestSubject] = useState('BIG X SPORTS 360 Matchday Digest');
  const [digestHeadline, setDigestHeadline] = useState('Latest Cricket Scores & Match Insights');
  const [digestSummary, setDigestSummary] = useState(
    'Catch live cricket scores, tactical match analysis, and video highlights directly on BIG X SPORTS 360.'
  );
  const [digestCtaText, setDigestCtaText] = useState('Read Latest Coverage');
  const [digestCtaUrl, setDigestCtaUrl] = useState('https://www.bigxsports360.com');

  const loadSubscribers = async () => {
    setLoadingSubscribers(true);
    try {
      const list = await getNewsletterSubscribers();
      const activeOnly = list.filter((sub) => sub.is_active !== false);
      setSubscribers(activeOnly);
      setSelectedEmails(activeOnly.map((sub) => sub.email));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load subscribers';
      toast.error('Subscribers Error', msg);
    } finally {
      setLoadingSubscribers(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'newsletter' && subscribers.length === 0) {
      loadSubscribers();
    }
  }, [activeTab]);

  const filteredSubscribers = useMemo(() => {
    const q = subscriberSearch.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((sub) => sub.email.toLowerCase().includes(q));
  }, [subscribers, subscriberSearch]);

  const toggleSubscriber = (email: string) => {
    setSelectedEmails((prev) =>
      prev.includes(email) ? prev.filter((item) => item !== email) : [...prev, email]
    );
  };

  const toggleAllVisible = () => {
    const visibleEmails = filteredSubscribers.map((s) => s.email);
    const allSelected = visibleEmails.length > 0 && visibleEmails.every((e) => selectedEmails.includes(e));
    if (allSelected) {
      setSelectedEmails((prev) => prev.filter((e) => !visibleEmails.includes(e)));
    } else {
      setSelectedEmails((prev) => Array.from(new Set([...prev, ...visibleEmails])));
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSendError(null);
    setLastResult(null);

    try {
      const result = await sendAdminEmail({
        to: toEmail,
        templateId: 'admin-notification',
        subject,
        useSandboxSender,
        variables: {
          SUBJECT: subject,
          HEADING: heading,
          RECIPIENT_NAME: recipientName || 'Reader',
          MESSAGE: message,
          CTA_TEXT: ctaText || 'Visit BIG X SPORTS 360',
          CTA_URL: ctaUrl || 'https://www.bigxsports360.com',
          SENT_BY: sentBy || 'BIG X SPORTS 360 Admin Desk',
        },
      });
      setLastResult(result);
      toast.success('Email Sent', `Dispatched via Resend (ID: ${result.id || 'queued'})`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send email';
      setSendError(msg);
      toast.error('Send Failed', msg);
    } finally {
      setSending(false);
    }
  };

  const handleSendNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEmails.length === 0) {
      toast.error('No Recipients', 'Select at least one newsletter subscriber.');
      return;
    }

    setSending(true);
    setSendError(null);
    setLastResult(null);

    try {
      const result = await sendAdminEmail({
        to: selectedEmails,
        templateId: 'newsletter-dispatch',
        subject: digestSubject,
        mode: 'batch',
        useSandboxSender,
        variables: {
          SUBJECT: digestSubject,
          HEADLINE: digestHeadline,
          SUMMARY: digestSummary,
          CTA_TEXT: digestCtaText || 'Read Latest Coverage',
          CTA_URL: digestCtaUrl || 'https://www.bigxsports360.com',
        },
      });
      setLastResult(result);
      toast.success('Newsletter Sent', `Queued for ${result.recipientCount} subscriber(s).`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send newsletter batch';
      setSendError(msg);
      toast.error('Dispatch Failed', msg);
    } finally {
      setSending(false);
    }
  };

  const emailIds = lastResult?.ids?.length
    ? lastResult.ids
    : lastResult?.id
      ? [lastResult.id]
      : [];

  return (
    <div className="space-y-6 max-w-4xl pb-10">
      <AdminPageHero
        description="Send emails via updates@mail.bigxsports360.com or newsletter batches."
        count={subscribers.length}
        countLabel="subscribers"
        rightSlot={
          <a
            href="https://resend.com/emails"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0b1120] hover:bg-[#131d31] text-slate-300 hover:text-white text-xs font-medium border border-[#1b2538] transition-colors"
          >
            Resend Dashboard <ExternalLink className="w-3.5 h-3.5" />
          </a>
        }
      />

      {!session && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-[#18130c] border border-[#3d2d14] text-amber-300 text-xs">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Signed in with local fallback session. Live calls to <code>send-email</code> require a Supabase Auth session.
          </span>
        </div>
      )}

      {/* Clean Segmented Tabs */}
      <div className="inline-flex items-center gap-1 bg-[#0b1120] p-1 rounded-lg border border-[#1b2538]">
        <button
          type="button"
          onClick={() => {
            setActiveTab('notification');
            setSendError(null);
            setLastResult(null);
          }}
          className={cn(
            'inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer',
            activeTab === 'notification'
              ? 'bg-[#dc2626] text-white'
              : 'text-slate-400 hover:text-white'
          )}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Admin Notification & Test
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab('newsletter');
            setSendError(null);
            setLastResult(null);
          }}
          className={cn(
            'inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer',
            activeTab === 'newsletter'
              ? 'bg-[#dc2626] text-white'
              : 'text-slate-400 hover:text-white'
          )}
        >
          <Users className="w-3.5 h-3.5" />
          Newsletter Dispatch ({subscribers.length})
        </button>
      </div>

      {/* Feedback Alerts */}
      {sendError && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-500/10 border border-red-500/25 text-red-400 text-xs sm:text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{sendError}</span>
        </div>
      )}

      {lastResult && (
        <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs sm:text-sm space-y-2">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Sent {lastResult.recipientCount} email(s) via template{' '}
              <code>{lastResult.templateId}</code> from <code>{lastResult.from}</code>
            </span>
          </div>
          {emailIds.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {emailIds.slice(0, 5).map((id) => (
                <a
                  key={id}
                  href={`https://resend.com/emails/${id}?tab=insights`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#070b14] border border-emerald-500/30 text-emerald-300 hover:text-white text-xs font-mono"
                >
                  {id.slice(0, 12)}... <ExternalLink className="w-3 h-3" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 1: Admin Notification / Test */}
      {activeTab === 'notification' ? (
        <form
          onSubmit={handleSendNotification}
          className="bg-[#0d1526] border border-[#1b2538] rounded-lg p-5 sm:p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Recipient Email(s)
              </label>
              <input
                type="text"
                required
                value={toEmail}
                onChange={(e) => setToEmail(e.target.value)}
                placeholder="admin@bigxsports360.com"
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm placeholder-slate-500 focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Recipient Name
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Reader"
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm placeholder-slate-500 focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Heading</label>
              <input
                type="text"
                required
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Message Body</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] resize-y transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Button Text</label>
              <input
                type="text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Button URL</label>
              <input
                type="url"
                value={ctaUrl}
                onChange={(e) => setCtaUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Sent By Label</label>
              <input
                type="text"
                value={sentBy}
                onChange={(e) => setSentBy(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#1b2538]">
            <label className="inline-flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={useSandboxSender}
                onChange={(e) => setUseSandboxSender(e.target.checked)}
                className="rounded border-[#2a3954] bg-[#070b14] text-[#dc2626] focus:ring-[#dc2626]"
              />
              Use sandbox sender (<code>onboarding@resend.dev</code>) while DNS propagates
            </label>

            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer "
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Send via Resend
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* TAB 2: Newsletter Dispatch */
        <form
          onSubmit={handleSendNewsletter}
          className="bg-[#0d1526] border border-[#1b2538] rounded-lg p-5 sm:p-6 space-y-5"
        >
          {/* Subscribers Selector */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Newsletter Subscribers ({selectedEmails.length} selected of {subscribers.length})
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleAllVisible}
                  className="px-2.5 py-1 rounded-lg bg-[#101829] hover:bg-[#1a2740] text-slate-300 text-xs font-medium border border-[#1e293b] cursor-pointer"
                >
                  Toggle Visible
                </button>
                <button
                  type="button"
                  onClick={loadSubscribers}
                  disabled={loadingSubscribers}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#101829] hover:bg-[#1a2740] text-slate-300 text-xs font-medium border border-[#1e293b] cursor-pointer"
                >
                  <RefreshCw className={cn('w-3 h-3', loadingSubscribers && 'animate-spin')} />
                  Refresh
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={subscriberSearch}
                onChange={(e) => setSubscriberSearch(e.target.value)}
                placeholder="Filter subscriber email..."
                className="w-full pl-9 pr-3.5 py-2 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-xs sm:text-sm placeholder-slate-500 focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>

            <div className="max-h-44 overflow-y-auto rounded-md border border-[#1b2538] bg-[#070b14] divide-y divide-[#1b2538]">
              {loadingSubscribers ? (
                <div className="p-4 text-center text-xs text-slate-400">Loading subscribers...</div>
              ) : filteredSubscribers.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  No active subscribers found in <code>newsletter_subscribers</code>.
                </div>
              ) : (
                filteredSubscribers.map((sub) => (
                  <label
                    key={sub.id}
                    className="flex items-center justify-between px-3.5 py-2 text-xs text-slate-200 hover:bg-[#101829] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={selectedEmails.includes(sub.email)}
                        onChange={() => toggleSubscriber(sub.email)}
                        className="rounded border-[#2a3954] bg-[#070b14] text-[#dc2626]"
                      />
                      <span>{sub.email}</span>
                    </span>
                    <span className="text-slate-500">
                      {new Date(sub.subscribed_at).toLocaleDateString()}
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* Campaign Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Subject</label>
              <input
                type="text"
                required
                value={digestSubject}
                onChange={(e) => setDigestSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Headline</label>
              <input
                type="text"
                required
                value={digestHeadline}
                onChange={(e) => setDigestHeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Summary Content
            </label>
            <textarea
              required
              rows={4}
              value={digestSummary}
              onChange={(e) => setDigestSummary(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] resize-y transition-all"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">CTA Text</label>
              <input
                type="text"
                value={digestCtaText}
                onChange={(e) => setDigestCtaText(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">CTA URL</label>
              <input
                type="url"
                value={digestCtaUrl}
                onChange={(e) => setDigestCtaUrl(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#070b14] border border-[#1e293b] rounded-md text-white text-sm focus:outline-none focus:border-[#dc2626] transition-all"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-[#1b2538]">
            <button
              type="submit"
              disabled={sending || selectedEmails.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#dc2626] hover:bg-[#b91c1c] disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer "
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Dispatching...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" /> Send to {selectedEmails.length} Subscriber(s)
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
