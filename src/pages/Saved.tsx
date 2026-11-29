import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Compass, Trash2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { ExtendedProperty } from '../data';
import { HostelCard } from '../components/HostelCard';
import { BookingModal } from '../components/BookingModal';

import { GlassButton } from '../components/GlassButton';
export const Saved: React.FC = () => {
  const { savedProperties, toggleSave, properties, setSelectedPropertyId, showToast } = useAppContext();
  const navigate = useNavigate();

  const [modalProperty, setModalProperty] = useState<ExtendedProperty | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const extendedProperties = properties as ExtendedProperty[];
  const savedList = extendedProperties.filter((h) => savedProperties.includes(h.id));

  const handleOpenReserve = (property: ExtendedProperty) => {
    setModalProperty(property);
    setIsModalOpen(true);
  };

  const handleViewDetails = (id: number | string) => {
    setSelectedPropertyId(id);
    navigate('/details');
  };

  const handleClearAll = () => {
    savedProperties.forEach((id) => toggleSave(id));
    showToast('Saved list cleared');
  };

  return (
    <div className="w-full min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)] font-sans">
      <div className="max-w-5xl mx-auto px-[var(--page-gutter)] pt-6 pb-32 flex flex-col gap-5">

        <header className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] text-[var(--color-text-secondary)] leading-tight">Shortlist</p>
            <h1 className="text-[24px] font-bold tracking-[-0.015em] leading-tight">
              Saved hostels
              {savedList.length > 0 && (
                <span className="ml-2 text-[14px] font-medium text-[var(--color-text-secondary)] tabular-nums align-middle">
                  {savedList.length}
                </span>
              )}
            </h1>
          </div>

          {savedList.length > 0 && (
            <GlassButton
              type="button"
              onClick={handleClearAll}
              className="sk-btn sk-btn-sm sk-btn-danger-soft"
            >
              <Trash2 size={15} />
              Clear all
            </GlassButton>
          )}
        </header>

        {savedList.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {savedList.map((property) => (
              <HostelCard
                key={property.id}
                property={property}
                isSaved={true}
                onToggleSave={toggleSave}
                onReserve={handleOpenReserve}
                onViewDetails={handleViewDetails}
              />
            ))}
          </div>
        ) : (
          <div className="pt-20 pb-10 px-6 text-center flex flex-col items-center">
            <Heart size={56} strokeWidth={1.5} className="text-[var(--color-accent)] mb-4" />
            <h2 className="text-[18px] font-semibold">You have no saved hostels</h2>
            <p className="text-[15px] text-[var(--color-text-secondary)] max-w-xs mt-1.5 leading-relaxed">
              Browse student hostels across Legon, Ayeduase and Cape Coast, then tap the heart to shortlist.
            </p>
            <GlassButton
              type="button"
              onClick={() => navigate('/')}
              className="sk-btn mt-6"
            >
              <Compass size={18} />
              Explore hostels
            </GlassButton>
          </div>
        )}

      </div>

      {/* Direct Booking Modal */}
      {isModalOpen && modalProperty && (
        <BookingModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          property={modalProperty}
        />
      )}
    </div>
  );
};
