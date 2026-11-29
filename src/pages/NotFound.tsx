import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { GlassButton } from '../components/GlassButton';

export const NotFound: React.FC = () => {
  const navigate = useNavigate();
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-[var(--page-gutter)]">
      <div className="sk-card max-w-sm w-full p-8 text-center flex flex-col items-center gap-3">
        <span className="w-14 h-14 rounded-full bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] flex items-center justify-center">
          <Compass size={26} />
        </span>
        <h1 className="text-[22px] font-bold">Page not found</h1>
        <p className="text-[15px] text-[var(--color-text-secondary)] leading-relaxed">The page you're looking for doesn't exist or has moved.</p>
        <div className="flex flex-col gap-2 w-full mt-2">
          <GlassButton type="button" onClick={() => navigate('/')} className="sk-btn sk-btn-block">Go home</GlassButton>
          <GlassButton type="button" onClick={() => navigate('/explore')} className="sk-btn sk-btn-soft sk-btn-block">Explore hostels</GlassButton>
        </div>
      </div>
    </div>
  );
};
