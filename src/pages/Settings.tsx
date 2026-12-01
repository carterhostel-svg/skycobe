import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CreditCard, KeyRound, LogOut, ShieldCheck, User, ChevronRight, Receipt, Loader2 } from 'lucide-react';
import { PageHeader } from '../components/layout/PageHeader';
import { GlassButton } from '../components/GlassButton';
import { useAppContext } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { goToLogin, isRealUser, signOutAll } from '../lib/auth';

type Segment = 'account' | 'security' | 'notifications' | 'payments';

const SEGMENTS: { id: Segment; icon: typeof User; label: string; hint: string }[] = [
  { id: 'account', icon: User, label: 'Account', hint: 'Your name and phone number.' },
  { id: 'security', icon: ShieldCheck, label: 'Login & security', hint: 'Password and signed-in devices.' },
  { id: 'notifications', icon: Bell, label: 'Notifications', hint: 'Choose which emails you get.' },
  { id: 'payments', icon: CreditCard, label: 'Payments', hint: 'Your payment history.' },
];

const splitName = (full: string) => {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] ?? '', last: parts.slice(1).join(' ') };
};

const ghs = (n: number) => `GH₵${Number(n).toLocaleString('en-GH', { maximumFractionDigits: 2 })}`;

// ── small building blocks ───────────────────────────────────────────────────────────────
const Field: React.FC<{ label: string; children: React.ReactNode; hint?: string }> = ({ label, children, hint }) => (
  <div className="flex flex-col">
    <label className="sk-label">{label}</label>
    {children}
    {hint && <p className="mt-1.5 text-[13px] text-[var(--color-text-secondary)]">{hint}</p>}
  </div>
);

const Toggle: React.FC<{ checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; label: string }> = ({ checked, disabled, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={`relative w-12 h-7 shrink-0 rounded-full transition-colors ${checked ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-surface-hover)]'} ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
  >
    <span className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
  </button>
);

// ── sections ────────────────────────────────────────────────────────────────────────────
const AccountSection: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, refreshProfile, showToast } = useAppContext();
  const initial = useMemo(() => {
    const first = profile?.first_name || user?.user_metadata?.first_name;
    const last = profile?.last_name || user?.user_metadata?.last_name;
    if (first || last) return { first: first ?? '', last: last ?? '' };
    return splitName(profile?.full_name || user?.user_metadata?.full_name || '');
  }, [profile, user]);

  const [first, setFirst] = useState(initial.first);
  const [last, setLast] = useState(initial.last);
  const [phone, setPhone] = useState(profile?.phone || user?.user_metadata?.phone || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFirst(initial.first);
    setLast(initial.last);
    setPhone(profile?.phone || user?.user_metadata?.phone || '');
  }, [initial, profile?.phone, user?.user_metadata?.phone]);

  const avatar = profile?.avatar_url || user?.user_metadata?.avatar_url;
  const initials = ((first[0] ?? '') + (last[0] ?? '') || (user?.email?.[0] ?? '?')).toUpperCase();
  const dirty = first.trim() !== initial.first || last.trim() !== initial.last || phone.trim() !== (profile?.phone || user?.user_metadata?.phone || '');
  const valid = first.trim().length >= 2 && phone.trim().length >= 6;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    try {
      const updates = {
        first_name: first.trim(),
        last_name: last.trim(),
        full_name: `${first.trim()} ${last.trim()}`.trim(),
        phone: phone.trim(),
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.auth.updateUser({ data: updates });
      if (error) throw error;
      if (user?.id) await supabase.from('profiles').update(updates).eq('id', user.id);
      await refreshProfile();
      showToast('Account details saved');
    } catch (err: any) {
      showToast(err?.message || 'Could not save your details');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-5 max-w-xl">
      <div className="flex items-center gap-4">
        {avatar ? (
          <img src={avatar} alt="" className="w-20 h-20 rounded-full object-cover" />
        ) : (
          <div className="w-20 h-20 rounded-full bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] flex items-center justify-center text-2xl font-bold">{initials}</div>
        )}
        <div className="flex flex-col gap-2 items-start">
          <p className="text-[15px] font-semibold">Profile photo</p>
          <GlassButton type="button" className="sk-btn sk-btn-soft sk-btn-sm" onClick={() => navigate('/edit-profile')}>Change photo</GlassButton>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field label="First name"><input className="sk-input" value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" /></Field>
        <Field label="Last name"><input className="sk-input" value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" /></Field>
      </div>

      <Field label="Email" hint="Your email is your sign-in and where we send receipts. It can't be changed here.">
        <input className="sk-input opacity-70" value={user?.email ?? ''} readOnly />
      </Field>

      <Field label="Phone number">
        <input className="sk-input" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="+233 50 123 4567" />
      </Field>

      <div className="flex items-center justify-between gap-3 pt-1">
        <button type="button" className="text-[14px] font-semibold text-[var(--color-accent-ink)]" onClick={() => navigate('/edit-profile')}>
          More profile details <ChevronRight size={14} className="inline -mt-0.5" />
        </button>
        <GlassButton type="submit" disabled={!dirty || !valid || saving} className="sk-btn">
          {saving ? <Loader2 size={18} className="animate-spin" /> : 'Save changes'}
        </GlassButton>
      </div>
    </form>
  );
};

const SecuritySection: React.FC = () => {
  const { user, showToast } = useAppContext();
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const provider = user?.app_metadata?.provider ?? 'email';
  const usesPassword = provider === 'email';
  const mismatch = confirm.length > 0 && pw !== confirm;
  const canSubmit = pw.length >= 8 && pw === confirm && !busy;

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return showToast(error.message || 'Could not change your password');
    setPw('');
    setConfirm('');
    showToast('Password updated');
  };

  const signOutEverywhere = async () => {
    try { await supabase.auth.signOut({ scope: 'global' }); } catch { /* fall through */ }
    await signOutAll();
  };

  return (
    <div className="flex flex-col gap-8 max-w-xl">
      {usesPassword ? (
        <form onSubmit={changePassword} className="flex flex-col gap-4">
          <div className="flex items-center gap-2"><KeyRound size={18} className="text-[var(--color-accent)]" /><h3 className="text-[16px] font-semibold">Change password</h3></div>
          <Field label="New password" hint="At least 8 characters.">
            <input className="sk-input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
          </Field>
          <Field label="Confirm new password">
            <input className="sk-input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" aria-invalid={mismatch} />
            {mismatch && <p className="mt-1.5 text-[13px] text-[var(--color-error)]">Passwords don't match.</p>}
          </Field>
          <div className="flex justify-end">
            <GlassButton type="submit" disabled={!canSubmit} className="sk-btn">
              {busy ? <Loader2 size={18} className="animate-spin" /> : 'Update password'}
            </GlassButton>
          </div>
        </form>
      ) : (
        <div className="sk-card p-4 flex gap-3 items-start bg-[var(--color-surface-2)]">
          <ShieldCheck size={20} className="text-[var(--color-accent)] shrink-0 mt-0.5" />
          <p className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
            You sign in with {provider === 'google' ? 'Google' : provider}, so there is no Castige password to change. Manage your password with that account.
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-[var(--color-border)] pt-6">
        <div className="flex items-center gap-2"><LogOut size={18} className="text-[var(--color-accent)]" /><h3 className="text-[16px] font-semibold">Signed-in devices</h3></div>
        <p className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">Lost a phone or used a shared computer? Sign out of Castige on every device, including this one.</p>
        <div><GlassButton type="button" className="sk-btn sk-btn-danger-soft" onClick={signOutEverywhere}>Sign out of all devices</GlassButton></div>
      </div>
    </div>
  );
};

interface NotifPrefs { bookings: boolean; messages: boolean; promos: boolean }
const DEFAULT_PREFS: NotifPrefs = { bookings: true, messages: true, promos: false };

const NotificationsSection: React.FC = () => {
  const { user, showToast } = useAppContext();
  const [prefs, setPrefs] = useState<NotifPrefs>({ ...DEFAULT_PREFS, ...(user?.user_metadata?.notification_prefs ?? {}) });

  const update = async (key: keyof NotifPrefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next); // optimistic
    const { error } = await supabase.auth.updateUser({ data: { notification_prefs: next } });
    if (error) {
      setPrefs(prefs);
      showToast('Could not save that change');
    }
  };

  const rows: { key: keyof NotifPrefs | 'receipts'; title: string; text: string }[] = [
    { key: 'receipts', title: 'Payment receipts', text: 'A receipt after every payment. These are always sent.' },
    { key: 'bookings', title: 'Booking updates', text: 'Confirmations, changes and reminders about your reservations.' },
    { key: 'messages', title: 'Messages from hostels', text: 'Important notes from the hostel manager you booked with.' },
    { key: 'promos', title: 'Offers and news', text: 'Occasional deals and new hostels near your campus.' },
  ];

  return (
    <div className="sk-list max-w-xl">
      {rows.map((r) => (
        <div key={r.key} className="flex items-center gap-4 px-4 py-4">
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-semibold">{r.title}</p>
            <p className="text-[13px] leading-snug text-[var(--color-text-secondary)] mt-0.5">{r.text}</p>
          </div>
          <Toggle
            label={r.title}
            checked={r.key === 'receipts' ? true : prefs[r.key]}
            disabled={r.key === 'receipts'}
            onChange={(v) => r.key !== 'receipts' && update(r.key, v)}
          />
        </div>
      ))}
    </div>
  );
};

interface PaymentRow { reference: string; amount: number; currency: string | null; status: string; channel: string | null; paid_at: string | null; created_at: string }

const STATUS: Record<string, { label: string; cls: string }> = {
  success: { label: 'Paid', cls: 'bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)]' },
  pending: { label: 'Pending', cls: 'bg-[#fef3c7] text-[#92400e]' },
  failed: { label: 'Failed', cls: 'bg-[var(--color-error-muted)] text-[var(--color-error)]' },
  mismatch: { label: 'Failed', cls: 'bg-[var(--color-error-muted)] text-[var(--color-error)]' },
};

const PaymentsSection: React.FC = () => {
  const [rows, setRows] = useState<PaymentRow[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    const { data, error: err } = await supabase
      .from('payments')
      .select('reference, amount, currency, status, channel, paid_at, created_at')
      .order('created_at', { ascending: false })
      .limit(50);
    if (err) { setError(true); setRows([]); return; }
    setRows((data ?? []) as PaymentRow[]);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="flex flex-col gap-5 max-w-xl">
      <div className="sk-card p-4 flex gap-3 items-start bg-[var(--color-surface-2)]">
        <CreditCard size={20} className="text-[var(--color-accent)] shrink-0 mt-0.5" />
        <p className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
          Payments are handled securely by Paystack with Mobile Money or card. Castige never sees or stores your card or MoMo details, so there is nothing to save here.
        </p>
      </div>

      <div className="flex items-center gap-2"><Receipt size={18} className="text-[var(--color-accent)]" /><h3 className="text-[16px] font-semibold">Payment history</h3></div>

      {rows === null ? (
        <div className="py-8 flex justify-center"><Loader2 className="animate-spin text-[var(--color-text-secondary)]" /></div>
      ) : error ? (
        <div className="sk-card py-8 px-6 text-center flex flex-col items-center gap-3">
          <p className="text-[14px] text-[var(--color-text-secondary)]">We couldn't load your payments.</p>
          <GlassButton type="button" className="sk-btn sk-btn-soft sk-btn-sm" onClick={load}>Try again</GlassButton>
        </div>
      ) : rows.length === 0 ? (
        <div className="sk-card py-10 px-6 text-center">
          <p className="text-[15px] font-semibold">No payments yet</p>
          <p className="text-[14px] text-[var(--color-text-secondary)] mt-1">When you reserve a room, your payment will show up here.</p>
        </div>
      ) : (
        <div className="sk-list">
          {rows.map((p) => {
            const s = STATUS[p.status] ?? { label: p.status, cls: 'bg-[var(--color-surface-2)] text-[var(--color-text-secondary)]' };
            const when = new Date(p.paid_at ?? p.created_at).toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric' });
            return (
              <div key={p.reference} className="flex items-center gap-3 px-4 py-3.5">
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold">{ghs(p.amount)}</p>
                  <p className="text-[12.5px] text-[var(--color-text-secondary)] truncate">
                    {when}{p.channel ? ` · ${p.channel.replace('_', ' ')}` : ''} · {p.reference}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[12px] font-semibold ${s.cls}`}>{s.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ── page ────────────────────────────────────────────────────────────────────────────────
export const Settings: React.FC = () => {
  const { user } = useAppContext();
  const [segment, setSegment] = useState<Segment>('account');
  const current = SEGMENTS.find((s) => s.id === segment)!;

  if (!isRealUser(user)) {
    return (
      <div className="flex-1 w-full flex flex-col bg-app-bg min-h-screen">
        <PageHeader title="Settings" />
        <div className="max-w-md mx-auto w-full px-[var(--page-gutter)] py-10">
          <div className="sk-card py-10 px-6 text-center flex flex-col items-center gap-3">
            <User size={40} strokeWidth={1.5} className="text-[var(--color-accent)]" />
            <h2 className="text-[17px] font-semibold">Sign in to manage your settings</h2>
            <p className="text-[14px] text-[var(--color-text-secondary)] leading-relaxed">Your details, notifications and payment history live in your account.</p>
            <GlassButton type="button" className="sk-btn mt-2" onClick={() => goToLogin('/login')}>Sign in</GlassButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 w-full flex flex-col bg-app-bg min-h-screen">
      <PageHeader title="Settings" />

      <div className="max-w-screen-xl mx-auto w-full px-[var(--page-gutter)] py-4 pb-32 flex-1 flex flex-col md:flex-row gap-5 md:gap-8 items-stretch md:items-start">
        {/* Sections: chips on phones, sidebar on larger screens */}
        <nav aria-label="Settings sections" className="md:w-[260px] shrink-0 flex md:flex-col gap-2 overflow-x-auto md:overflow-visible hide-scrollbar md:bg-card-bg md:rounded-[var(--radius-card)] md:p-3">
          {SEGMENTS.map((s) => {
            const active = s.id === segment;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSegment(s.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-2.5 whitespace-nowrap rounded-[var(--radius-control)] px-4 py-2.5 md:py-3.5 text-[14.5px] transition-colors ${
                  active ? 'bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] font-semibold' : 'bg-[var(--color-card-bg)] md:bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <s.icon size={18} />
                <span>{s.label}</span>
              </button>
            );
          })}
        </nav>

        <section className="flex-1 w-full bg-card-bg rounded-[var(--radius-card)] p-5 md:p-8 min-w-0">
          <div className="pb-5 mb-6 border-b border-[var(--color-border)]">
            <h2 className="text-[1.25rem] font-bold tracking-tight">{current.label}</h2>
            <p className="text-[14px] text-[var(--color-text-secondary)] mt-1">{current.hint}</p>
          </div>
          {segment === 'account' && <AccountSection />}
          {segment === 'security' && <SecuritySection />}
          {segment === 'notifications' && <NotificationsSection />}
          {segment === 'payments' && <PaymentsSection />}
        </section>
      </div>
    </div>
  );
};
