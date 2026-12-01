import { useNavigate } from "react-router-dom";
import React, { useState } from 'react';
import { ChevronLeft, Video, Play, MapPin } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PROPERTIES } from '../data';
import { PageHeader } from '../components/layout/PageHeader';
import { BlazingRifts } from '../components/BlazingRifts';

import { GlassButton } from '../components/GlassButton';
export const VirtualTour: React.FC = () => {
  const { setCurrentView, showToast, properties } = useAppContext();
  const navigate = useNavigate();
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);

  const featuredTours = properties.slice(0, 3);

  return (
    <div className="w-full flex-1 flex flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)] font-sans relative">
      <PageHeader 
        title="Virtual Tours"
        showBackButton={true}
        onBack={() => navigate("/")}
      />

      <div className="w-full pb-20">
        <div className="max-w-screen-xl mx-auto px-5 py-6">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-[var(--color-accent-muted)] text-[var(--color-accent-ink)] rounded-full flex items-center justify-center mx-auto mb-4">
              <Video size={32} />
            </div>
            <h2 className="text-[22px] font-bold tracking-[-0.01em] text-[var(--color-text-primary)] mb-2">Explore look-alikes</h2>
            <p className="text-[15px] text-[var(--color-text-secondary)] max-w-md mx-auto leading-relaxed">Experience video walkthroughs of top-rated student properties before making a decision.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredTours.map((property) => (
              <div key={property.id} className="sk-card overflow-hidden transition-shadow flex flex-col cursor-pointer hover:shadow-[var(--shadow-float-val)] group" onClick={() => setSelectedVideo(property.img)}>
                <div className="relative h-[200px] w-full">
                  <img src={property.img} alt={property.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/20 transition-colors">
                    <div className="w-14 h-14 bg-white/95 rounded-full flex items-center justify-center text-[#00875d] pl-1 shadow-lg">
                      <Play size={24} fill="currentColor" />
                    </div>
                  </div>
                  <div className="absolute top-3 left-3 bg-white/95 text-[#00875d] text-[12px] font-semibold px-3 py-1 rounded-full shadow-sm">
                    Featured
                  </div>
                </div>
                <div className="p-4 flex flex-col gap-1">
                  <h3 className="text-[17px] font-semibold text-[var(--color-text-primary)]">{property.name}</h3>
                  <div className="flex items-center text-[14px] text-[var(--color-text-secondary)] gap-1">
                    <MapPin size={14} className="text-[var(--color-accent)]" /> {property.loc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selectedVideo && (
        <div className="absolute inset-0 z-50 bg-black/95 flex flex-col">
          <div className="p-4 flex justify-end">
            <button 
              onClick={() => setSelectedVideo(null)}
              className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center p-4">
             <div className="relative w-full aspect-video rounded-[var(--radius-card)] overflow-hidden flex items-center justify-center group">
                {selectedVideo.includes('pano') ? (
                  <img onClick={() => { setSelectedVideo(null); navigate("/details"); }} src={selectedVideo} className="absolute inset-0 w-full h-full object-cover blur-sm opacity-50 cursor-pointer" />
                ) : (
                  <BlazingRifts />
                )}
             </div>
          </div>
          <div className="p-6 text-center">
            <GlassButton 
              onClick={() => { setSelectedVideo(null); navigate("/details"); }}
              className="sk-btn sk-btn-block max-w-[300px]"
            >
              Book this room
            </GlassButton>
          </div>
        </div>
      )}
    </div>
  );
};
