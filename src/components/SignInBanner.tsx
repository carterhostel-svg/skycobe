import React from 'react';
import { LogIn } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { goToLogin, isRealUser } from '../lib/auth';
import { GlassButton } from './GlassButton';

/** Shown to logged-out and demo visitors so they can reach sign in / sign up. */
export const SignInBanner: React.FC = () => {
  const { user } = useAppContext();
  if (isRealUser(user)) return null;
  return (
    <div className="sk-card p-4 flex flex-col gap-3">
      <div>
        <div className="text-[16px] font-semibold flex items-center gap-2"><LogIn size={18} /> Sign in to book and pay</div>
        <p className="text-[14px] text-[var(--color-text-secondary)] mt-1">
          {user ? 'You’re browsing in demo mode. Create a real account to reserve rooms and get receipts and alerts.' : 'Create an account or log in to reserve rooms and get receipts and alerts.'}
        </p>
      </div>
      <div className="flex gap-2.5">
        <GlassButton type="button" className="sk-btn flex-1" onClick={() => goToLogin('/login')}>Log in</GlassButton>
        <GlassButton type="button" className="sk-btn sk-btn-soft flex-1" onClick={() => goToLogin('/signup')}>Sign up</GlassButton>
      </div>
    </div>
  );
};
