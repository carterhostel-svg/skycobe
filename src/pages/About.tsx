import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, MapPin, Wallet } from 'lucide-react';
import { StaticPage, StaticSection } from '../components/layout/StaticPage';
import { GlassButton } from '../components/GlassButton';

const PILLARS = [
  { icon: ShieldCheck, title: 'Verified hostels', text: 'Every listing is checked so you know the room you see is the room you get.' },
  { icon: MapPin, title: 'Close to campus', text: 'Search on a map, see walking distance to campus and the places you use every day.' },
  { icon: Wallet, title: 'Clear pricing', text: 'Semester prices and room types are shown up front, with no surprises at booking.' },
];

export const About: React.FC = () => {
  const navigate = useNavigate();
  return (
    <StaticPage
      title="About Skycobe"
      intro="Skycobe helps students in Accra find, compare and reserve hostel rooms with confidence."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {PILLARS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="sk-card p-4 flex flex-col gap-2">
            <span className="w-10 h-10 rounded-full bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] flex items-center justify-center">
              <Icon size={20} />
            </span>
            <h3 className="text-[16px] font-semibold">{title}</h3>
            <p className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">{text}</p>
          </div>
        ))}
      </div>

      <StaticSection title="Our mission">
        <p>Finding a place to live shouldn't be the hardest part of starting the semester. We bring listings, photos, prices and locations into one place so you can decide quickly and book safely.</p>
      </StaticSection>

      <StaticSection title="For hostel owners">
        <p>List your property, manage rooms and reach students who are actively searching. Create an owner account to get started.</p>
      </StaticSection>

      <GlassButton type="button" onClick={() => navigate('/explore')} className="sk-btn sk-btn-block">Find a hostel</GlassButton>
    </StaticPage>
  );
};
