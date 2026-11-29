import React from 'react';

export function PageContainer({ children, className = '' }: { children: React.ReactNode, className?: string }) {
  return (
    <div className={`
      px-[var(--page-gutter)]      /* horizontal padding */
      pt-4                      /* vertical padding */
      max-w-screen-2xl mx-auto  /* cap max width */
      w-full
      ${className}
    `}>
      {children}
    </div>
  );
}
