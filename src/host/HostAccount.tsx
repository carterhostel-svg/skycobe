import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LifeBuoy, LogOut } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAppContext } from '../context/AppContext';
import { GlassButton } from '../components/GlassButton';
import { ROLE_META } from '../types/roles';
import { HostPage } from './ui';

export const HostAccount: React.FC = () => {
  const navigate = useNavigate();
  const { profile, user } = useAppContext();
  const name = profile?.full_name || [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || 'Host';
  const rows: [string, string][] = [
    ['Email', user?.email || '—'],
    ['Phone', profile?.phone || '—'],
    ['Account type', profile?.role ? ROLE_META[profile.role].label : '—'],
  ];
  return (
    <HostPage title="Account">
      <div className="sk-card p-5 flex items-center gap-4">
        {profile?.avatar_url
          ? <img src={profile.avatar_url} alt="" className="w-16 h-16 rounded-full object-cover" />
          : <span className="w-16 h-16 rounded-full bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] flex items-center justify-center text-[24px] font-bold">{name[0]}</span>}
        <div className="min-w-0"><h2 className="text-[19px] font-bold truncate">{name}</h2><p className="text-[14px] text-[var(--color-text-secondary)] truncate">{user?.email}</p></div>
      </div>
      <div className="sk-list">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 px-5 py-3.5 text-[15px]"><span className="text-[var(--color-text-secondary)]">{k}</span><span className="font-semibold truncate">{v}</span></div>
        ))}
      </div>
      <div className="sk-list">
        <button type="button" className="sk-row" onClick={() => navigate('/support')}><LifeBuoy size={19} className="text-[var(--color-accent)]" /><span className="flex-1 text-left font-medium">Help & support</span></button>
        <button type="button" className="sk-row" onClick={() => navigate('/')}><ArrowLeft size={19} className="text-[var(--color-accent)]" /><span className="flex-1 text-left font-medium">Switch to student view</span></button>
      </div>
      <GlassButton className="sk-btn sk-btn-danger-soft sk-btn-block" onClick={async () => { await supabase.auth.signOut(); navigate('/'); }}><LogOut size={17} /> Sign out</GlassButton>
    </HostPage>
  );
};
