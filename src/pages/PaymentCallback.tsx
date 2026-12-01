import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { GlassButton } from '../components/GlassButton';

export const PaymentCallback: React.FC = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [state, setState] = useState<'checking' | 'success' | 'failed' | 'pending'>('checking');
  const reference = params.get('reference') || params.get('trxref') || '';

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!reference || !token) return setState('failed');
      for (let i = 0; i < 5 && !cancelled; i++) {
        const r = await fetch(`/api/paystack/verify?reference=${encodeURIComponent(reference)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const j = await r.json().catch(() => ({}));
        if (j.status === 'success') {
          return setState('success');
        }
        if (j.status === 'failed' || j.status === 'mismatch' || j.status === 'unknown') return setState('failed');
        await new Promise((res) => setTimeout(res, 2000));
      }
      if (!cancelled) setState('pending');
    })();
    return () => { cancelled = true; };
  }, [reference]);

  const view = {
    checking: { icon: <Loader2 size={40} className="animate-spin" />, title: 'Confirming your payment…', text: 'Please don’t close this page.' },
    success: { icon: <CheckCircle2 size={40} />, title: 'Payment successful', text: 'Your room is reserved. A receipt has been emailed to you.' },
    failed: { icon: <XCircle size={40} />, title: 'Payment not completed', text: 'You have not been charged. You can try again from the property page.' },
    pending: { icon: <Loader2 size={40} />, title: 'Still processing', text: 'We’ll email you as soon as the payment is confirmed.' },
  }[state];

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center text-center p-6 gap-3">
      {view.icon}
      <h1 className="text-[22px] font-bold">{view.title}</h1>
      <p className="text-[15px] opacity-70 max-w-sm">{view.text}</p>
      {state !== 'checking' && (
        <GlassButton type="button" className="sk-btn mt-4" onClick={() => navigate(state === 'success' ? '/bookings' : '/explore')}>
          {state === 'success' ? 'View my bookings' : 'Back to browsing'}
        </GlassButton>
      )}
    </div>
  );
};
