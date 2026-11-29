import React from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from './PageHeader';

interface StaticPageProps {
  title: string;
  updated?: string;
  intro?: string;
  children: React.ReactNode;
}

/** Shared shell for text pages (About, Terms, Privacy, Help). */
export const StaticPage: React.FC<StaticPageProps> = ({ title, updated, intro, children }) => {
  const navigate = useNavigate();
  return (
    <div className="w-full min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)] animate-fadeIn">
      <PageHeader title={title} showBackButton onBack={() => navigate(-1)} />
      <div className="max-w-2xl mx-auto px-[var(--page-gutter)] pt-2 pb-32 flex flex-col gap-6">
        {(intro || updated) && (
          <div className="flex flex-col gap-1.5">
            {updated && <span className="text-[13px] text-[var(--color-text-secondary)]">Last updated {updated}</span>}
            {intro && <p className="text-[16px] leading-relaxed text-[var(--color-text-secondary)]">{intro}</p>}
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

export const StaticSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="sk-card p-5 flex flex-col gap-2.5">
    <h2 className="sk-section-title">{title}</h2>
    <div className="text-[15px] leading-relaxed text-[var(--color-text-secondary)] flex flex-col gap-2.5">{children}</div>
  </section>
);
