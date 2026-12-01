import React from 'react';

export const HostPage: React.FC<{ title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode }> = ({ title, subtitle, action, children }) => (
  <div className="w-full max-w-5xl mx-auto px-[var(--page-gutter)] pt-6 pb-32 lg:pb-12 flex flex-col gap-6 animate-fadeIn">
    <header className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight leading-tight">{title}</h1>
        {subtitle && <p className="text-[15px] text-[var(--color-text-secondary)] mt-1">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
    {children}
  </div>
);

export const Stat: React.FC<{ label: string; value: React.ReactNode; hint?: string; icon?: React.ReactNode }> = ({ label, value, hint, icon }) => (
  <div className="sk-card p-5 flex flex-col gap-2 min-w-0">
    <div className="flex items-center justify-between gap-2 text-[var(--color-text-secondary)]">
      <span className="text-[13px] font-medium truncate">{label}</span>
      {icon && <span className="text-[var(--color-accent)] shrink-0">{icon}</span>}
    </div>
    <span className="text-[28px] font-bold tabular-nums leading-none truncate">{value}</span>
    {hint && <span className="text-[12px] text-[var(--color-text-secondary)] truncate">{hint}</span>}
  </div>
);

export const Empty: React.FC<{ icon: React.ReactNode; title: string; text: string; action?: React.ReactNode }> = ({ icon, title, text, action }) => (
  <div className="sk-card py-12 px-6 flex flex-col items-center text-center gap-2">
    <span className="text-[var(--color-accent)]">{icon}</span>
    <h2 className="text-[18px] font-semibold">{title}</h2>
    <p className="text-[14px] text-[var(--color-text-secondary)] max-w-sm leading-relaxed">{text}</p>
    {action && <div className="mt-3">{action}</div>}
  </div>
);

export const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <label className="flex flex-col gap-1.5">
    <span className="text-[14px] font-semibold">{label}</span>
    {children}
    {hint && <span className="text-[12px] text-[var(--color-text-secondary)]">{hint}</span>}
  </label>
);

export const money = (n: number) => `GH₵${Math.round(n).toLocaleString('en-GB')}`;
