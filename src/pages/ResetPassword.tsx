import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { GlassButton } from '../components/GlassButton';

export const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // The reset link signs the user in temporarily; wait for that session.
    supabase.auth.getSession().then(({ data }) => setReady(Boolean(data.session)));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => { if (session) setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { toast.error('Use at least 8 characters.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Password updated. You are signed in.');
    navigate('/student/dashboard', { replace: true });
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-5 bg-[var(--color-bg)] text-[var(--color-text-primary)]">
      <form onSubmit={submit} className="sk-card w-full max-w-md p-6 flex flex-col gap-4">
        <h1 className="text-[22px] font-bold">Choose a new password</h1>
        {ready ? (
          <>
            <input type="password" autoComplete="new-password" placeholder="New password (8+ characters)"
              value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-border)] bg-transparent px-4 py-3 text-[16px]" />
            <GlassButton type="submit" disabled={busy} className="sk-btn">{busy ? 'Saving…' : 'Save password'}</GlassButton>
          </>
        ) : (
          <p className="text-[15px] opacity-70">This reset link is invalid or has expired. Go back to sign in and tap “Forgot password?” again.</p>
        )}
        <GlassButton type="button" className="sk-btn sk-btn-soft" onClick={() => navigate('/login')}>Back to sign in</GlassButton>
      </form>
    </div>
  );
};
