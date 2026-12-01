import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, CheckCircle2, Loader2, Mail, MessageCircle, Phone, Search, Send } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { GlassButton } from '../components/GlassButton';
import { useAppContext } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { isRealUser } from '../lib/auth';
import { FAQS, FAQ_CATEGORIES, type FaqCategory } from '../lib/faqs';

const TOPICS = ['Booking', 'Payment', 'Account', 'Hostel or listing', 'Something else'];

// Optional contact channels: a button only appears once its value is set in the environment.
const env = (import.meta as any).env ?? {};
const CONTACT_EMAIL: string = env.VITE_SUPPORT_EMAIL || '';
const CONTACT_PHONE: string = env.VITE_SUPPORT_PHONE || '';
const CONTACT_WHATSAPP: string = env.VITE_SUPPORT_WHATSAPP || '';

interface Ticket { ref: string; topic: string; status: string; created_at: string }

const TICKET_STATUS: Record<string, { label: string; cls: string }> = {
  open: { label: 'Received', cls: 'bg-[#fef3c7] text-[#92400e]' },
  in_progress: { label: 'In progress', cls: 'bg-[#dbeafe] text-[#1e40af]' },
  resolved: { label: 'Resolved', cls: 'bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)]' },
};

export const Support: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, showToast } = useAppContext();
  const signedIn = isRealUser(user);

  // ── answers ──
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | FaqCategory>('All');
  const answers = useMemo(() => {
    const t = query.trim().toLowerCase();
    return FAQS.filter((f) => (category === 'All' || f.category === category) && (!t || (f.q + ' ' + f.a).toLowerCase().includes(t)));
  }, [query, category]);

  // ── contact form ──
  const fullName = profile?.full_name || user?.user_metadata?.full_name || '';
  const [name, setName] = useState(fullName);
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('');
  const [bookingRef, setBookingRef] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot, left empty by people
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sentRef, setSentRef] = useState('');

  useEffect(() => { if (fullName && !name) setName(fullName); }, [fullName]); // eslint-disable-line react-hooks/exhaustive-deps

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const loadTickets = useCallback(async () => {
    if (!signedIn) return setTickets([]);
    const { data, error: err } = await supabase.from('support_tickets').select('ref, topic, status, created_at').order('created_at', { ascending: false }).limit(5);
    if (!err && data) setTickets(data as Ticket[]);
  }, [signedIn]);
  useEffect(() => { loadTickets(); }, [loadTickets]);

  const canSend = name.trim().length > 0 && (signedIn || /\S+@\S+\.\S+/.test(email)) && topic && message.trim().length >= 10 && !sending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    setSending(true);
    setError('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}) },
        body: JSON.stringify({ name, email, topic, bookingRef, message, website }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Could not send your message. Please try again.');
      setSentRef(json.ref);
      setMessage('');
      setBookingRef('');
      setTopic('');
      showToast('Message sent. We will reply by email.');
      loadTickets();
    } catch (err: any) {
      setError(err?.message || 'Could not send your message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const waLink = CONTACT_WHATSAPP ? `https://wa.me/${CONTACT_WHATSAPP.replace(/[^\d]/g, '')}` : '';

  return (
    <div className="flex-1 w-full flex flex-col bg-app-bg min-h-screen animate-fadeIn">
      <PageHeader title="Help & Support" />

      <div className="max-w-2xl mx-auto w-full px-[var(--page-gutter)] py-4 pb-32 flex flex-col gap-6">
        {/* Search + categories */}
        <div className="flex flex-col gap-3">
          <div className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
            <input className="sk-input pl-11" placeholder="Search for an answer" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search for an answer" />
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar" role="group" aria-label="Topics">
            {(['All', ...FAQ_CATEGORIES] as const).map((c) => (
              <button key={c} type="button" className="sk-chip" data-active={category === c} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>
            ))}
          </div>
        </div>

        {/* Answers */}
        <div className="sk-list">
          {answers.length === 0 && (
            <p className="px-4 py-6 text-center text-[15px] text-[var(--color-text-secondary)]">No answers found. Send us a message below and we will help.</p>
          )}
          {answers.map((f) => (
            <details key={f.q} className="group px-4 py-3.5">
              <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-[16px] font-semibold">
                {f.q}
                <ChevronDown size={18} className="shrink-0 text-[var(--color-text-secondary)] transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">{f.a}</p>
            </details>
          ))}
        </div>

        {/* Contact form */}
        <section className="sk-card p-5 flex flex-col gap-4" aria-labelledby="contact-title">
          <div>
            <h2 id="contact-title" className="sk-section-title">Still need help?</h2>
            <p className="text-[14px] text-[var(--color-text-secondary)] mt-1">Send us a message and we will reply by email.</p>
          </div>

          {sentRef ? (
            <div className="flex flex-col items-center text-center gap-2 py-4">
              <CheckCircle2 size={44} strokeWidth={1.5} className="text-[var(--color-accent)]" />
              <h3 className="text-[17px] font-semibold">Message sent</h3>
              <p className="text-[14px] text-[var(--color-text-secondary)] max-w-sm leading-relaxed">
                Your reference is <strong className="text-[var(--color-text-primary)]">{sentRef}</strong>. We sent a copy to your email and will reply there.
              </p>
              <GlassButton type="button" className="sk-btn sk-btn-soft sk-btn-sm mt-2" onClick={() => setSentRef('')}>Send another message</GlassButton>
            </div>
          ) : (
            <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="sk-label" htmlFor="sp-name">Your name</label>
                  <input id="sp-name" className="sk-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </div>
                <div>
                  <label className="sk-label" htmlFor="sp-email">Email</label>
                  <input id="sp-email" className={`sk-input ${signedIn ? 'opacity-70' : ''}`} type="email" value={signedIn ? user?.email ?? '' : email} readOnly={signedIn} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="sk-label" htmlFor="sp-topic">Topic</label>
                  <select id="sp-topic" className="sk-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
                    <option value="">Choose a topic</option>
                    {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="sk-label" htmlFor="sp-ref">Booking or payment reference <span className="font-normal text-[var(--color-text-secondary)]">(optional)</span></label>
                  <input id="sp-ref" className="sk-input" value={bookingRef} onChange={(e) => setBookingRef(e.target.value)} placeholder="e.g. SKY-1A2B3C" />
                </div>
              </div>

              <div>
                <label className="sk-label" htmlFor="sp-msg">How can we help?</label>
                <textarea id="sp-msg" className="sk-input h-32 py-3 resize-none" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} placeholder="Tell us what happened and what you expected." />
                <p className="mt-1 text-right text-[12px] text-[var(--color-text-secondary)]">{message.length}/2000</p>
              </div>

              {/* honeypot: hidden from people, bots tend to fill it */}
              <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] w-px h-px opacity-0" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} />

              {error && <p role="alert" className="text-[14px] text-[var(--color-error)]">{error}</p>}

              <GlassButton type="submit" disabled={!canSend} className="sk-btn sk-btn-block">
                {sending ? <Loader2 size={18} className="animate-spin" /> : <><Send size={17} /> Send message</>}
              </GlassButton>
            </form>
          )}

          {(CONTACT_EMAIL || CONTACT_PHONE || waLink) && (
            <div className="flex flex-wrap gap-2 pt-4 border-t border-[var(--color-border)]">
              {CONTACT_EMAIL && <GlassButton type="button" className="sk-btn sk-btn-soft sk-btn-sm" onClick={() => { window.location.href = `mailto:${CONTACT_EMAIL}`; }}><Mail size={16} /> Email</GlassButton>}
              {waLink && <GlassButton type="button" className="sk-btn sk-btn-soft sk-btn-sm" onClick={() => window.open(waLink, '_blank', 'noopener')}><MessageCircle size={16} /> WhatsApp</GlassButton>}
              {CONTACT_PHONE && <GlassButton type="button" className="sk-btn sk-btn-soft sk-btn-sm" onClick={() => { window.location.href = `tel:${CONTACT_PHONE.replace(/\s/g, '')}`; }}><Phone size={16} /> Call</GlassButton>}
            </div>
          )}
        </section>

        {/* Past requests */}
        {signedIn && tickets.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="sk-section-title">Your recent requests</h2>
            <div className="sk-list">
              {tickets.map((t) => {
                const s = TICKET_STATUS[t.status] ?? TICKET_STATUS.open;
                return (
                  <div key={t.ref} className="flex items-center gap-3 px-4 py-3.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-semibold">{t.topic}</p>
                      <p className="text-[12.5px] text-[var(--color-text-secondary)]">{t.ref} · {new Date(t.created_at).toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[12px] font-semibold ${s.cls}`}>{s.label}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <GlassButton type="button" className="sk-btn sk-btn-soft sk-btn-sm self-center" onClick={() => navigate('/help')}>Browse the full help center</GlassButton>
      </div>
    </div>
  );
};
