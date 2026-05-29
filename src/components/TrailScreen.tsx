import React from 'react';
import { Saber } from '../types';

interface TrailScreenProps {
  saberes: Saber[];
  activeSaberId: string | null;
  isPlaying: boolean;
  filterCategory: 'todos' | 'Família' | 'Saúde' | 'Histórias';
  onFilterChange: (category: 'todos' | 'Família' | 'Saúde' | 'Histórias') => void;
  onSelectSaber: (id: string) => void;
  onPlaySaber: (saber: Saber) => void;
  onOpenSaberDetail: (id: string) => void;
}

export default function TrailScreen({
  saberes,
  activeSaberId,
  isPlaying,
  filterCategory,
  onFilterChange,
  onSelectSaber,
  onPlaySaber,
  onOpenSaberDetail
}: TrailScreenProps) {
  
  // Filter saberes list based on category
  const publicSaberes = saberes.filter(s => s.approved);
  const filteredSaberes = filterCategory === 'todos' 
    ? publicSaberes 
    : publicSaberes.filter(s => s.category === filterCategory);

  // We find Mestre João to make sure he ALWAYS sits as the wide featured card
  const featuredSaber = publicSaberes.find(s => s.id === 'mestre-joao') || publicSaberes[0];
  
  // Standard grid items (exclude the featured one so it doesn't repeat, unless category is selected)
  const gridSaberes = filterCategory === 'todos'
    ? filteredSaberes.filter(s => s.id !== 'mestre-joao')
    : filteredSaberes;

  return (
    <div id="trail-screen-root" className="w-full space-y-gutter animate-fade-in pb-12">
      {/* Header Section */}
      <section className="mb-8 select-none">
        <h2 className="font-sans text-[32px] leading-10 font-bold text-primary mb-2">
          Saberes de Nossa Terra
        </h2>
        <p className="font-sans text-body-lg text-on-surface-variant max-w-2xl">
          Ouça a sabedoria guardada por gerações. Cada relato de áudio é um fragmento vivo de cuidado e história.
        </p>
      </section>

      {/* Category selector for quick access on mobile (since sidebar remains hidden on mobile) */}
      <div className="md:hidden flex gap-2 overflow-x-auto pb-4 scrollbar-none">
        {(['todos', 'Família', 'Saúde', 'Histórias'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => onFilterChange(cat)}
            className={`px-4 py-2 rounded-full font-sans text-sm font-bold whitespace-nowrap transition-all border ${
              filterCategory === cat
                ? 'bg-primary text-on-primary border-primary shadow-sm'
                : 'bg-surface-container-low text-on-surface-variant border-outline-variant hover:bg-surface-container-high'
            }`}
          >
            {cat === 'todos' ? 'Todos Saberes' : cat}
          </button>
        ))}
      </div>

      {/* Bento Grid of Saberes Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Render standard Grid Saberes */}
        {gridSaberes.map((saber) => {
          const isCurrentActive = activeSaberId === saber.id;
          const isCurrentlyPlaying = isCurrentActive && isPlaying;
          
          return (
            <article 
              key={saber.id}
              onClick={() => onOpenSaberDetail(saber.id)}
              className="group cursor-pointer bg-surface-container-low border-2 border-outline-variant rounded-3xl p-6 flex flex-col justify-between gap-6 hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
            >
              <div className="flex items-start justify-between">
                {/* Image and status badge */}
                <div className="relative">
                  <img 
                    src={saber.elderPortrait} 
                    alt={saber.elderName}
                    referrerPolicy="no-referrer"
                    className={`w-20 h-20 rounded-full object-cover border-4 ${
                      saber.status === 'Viva' ? 'border-primary-fixed' : 'border-outline-variant grayscale opacity-75'
                    }`}
                  />
                  <span className={`absolute bottom-0 right-0 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white ${
                    saber.status === 'Viva' ? 'bg-secondary' : 'bg-outline'
                  }`}>
                    {saber.status}
                  </span>
                </div>
                
                {/* Category Icon indicator */}
                <div className="text-right">
                  <span className="material-symbols-outlined text-tertiary text-3xl">
                    {saber.category === 'Saúde' ? 'spa' : saber.category === 'Família' ? 'family_restroom' : 'auto_stories'}
                  </span>
                </div>
              </div>

              {/* Title & Quoted wisdom statement */}
              <div className="space-y-2">
                <h3 className="font-sans text-xl font-bold text-primary group-hover:text-secondary duration-150">
                  {saber.elderName}
                </h3>
                <p className="font-sans text-sm text-on-surface-variant italic leading-relaxed line-clamp-3">
                  {saber.content}
                </p>
              </div>

              {/* Action buttons (Listen & Location) */}
              <div className="mt-auto pt-2 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-on-surface-variant font-sans text-xs font-bold">
                  <span className="material-symbols-outlined !text-lg">location_on</span>
                  <span>{saber.location}</span>
                </div>
                
                <button
                  onClick={(e) => {
                    e.stopPropagation(); // Avoid opening detail screen
                    onPlaySaber(saber);
                  }}
                  className={`w-full h-[52px] rounded-2xl flex items-center justify-center gap-3 font-sans text-sm font-bold active:scale-95 transition-transform border-b-4 ${
                    isCurrentActive
                      ? 'bg-secondary text-on-secondary border-on-secondary-fixed-variant'
                      : saber.status === 'Viva' 
                        ? 'bg-secondary-container text-on-secondary-container border-on-secondary-fixed-variant hover:bg-secondary-fixed'
                        : 'bg-primary-container text-on-primary-container border-primary hover:bg-primary-fixed-dim'
                  }`}
                >
                  <span className="material-symbols-outlined !text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {isCurrentlyPlaying ? 'pause_circle' : 'play_circle'}
                  </span>
                  <span>
                    {isCurrentActive ? (isCurrentlyPlaying ? 'Tocando...' : 'Pausado') : 'Ouvir agora'}
                  </span>
                </button>
              </div>
            </article>
          );
        })}

        {/* Card 4 (Featured Horizontal Wide Card) - render only if filter is 'todos' to keep layout pristine */}
        {filterCategory === 'todos' && featuredSaber && (
          <article 
            onClick={() => onOpenSaberDetail(featuredSaber.id)}
            className="md:col-span-2 cursor-pointer bg-primary-fixed border-2 border-outline-variant rounded-3xl p-6 lg:p-8 flex flex-col md:flex-row gap-6 lg:gap-8 transition-all duration-300 hover:shadow-lg group"
          >
            {/* Cinematic Featured landscape image */}
            <div className="md:w-1/3">
              <img 
                src={featuredSaber.elderPortrait} 
                alt={featuredSaber.elderName}
                referrerPolicy="no-referrer"
                className="w-full h-44 md:h-full rounded-2xl object-cover border-2 border-primary group-hover:border-secondary duration-300"
              />
            </div>

            {/* Title, big quote message, and full trail launcher */}
            <div className="md:w-2/3 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-3">
                  <span className="bg-primary text-white px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider">
                    Destaque do Mês
                  </span>
                  <span className="material-symbols-outlined text-primary text-3xl">forest</span>
                </div>
                
                <h3 className="font-sans text-2xl font-bold text-primary group-hover:text-secondary duration-150">
                  {featuredSaber.elderName}
                </h3>
                
                <p className="font-sans text-[20px] leading-[28px] font-medium text-primary mt-3 italic leading-relaxed">
                  {featuredSaber.content}
                </p>
              </div>

              <div className="mt-6 flex flex-wrap gap-4 items-center">
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlaySaber(featuredSaber);
                  }}
                  className="flex-1 min-w-[200px] bg-surface text-primary h-[52px] rounded-2xl flex items-center justify-center gap-3 font-sans text-sm font-bold active:scale-95 transition-transform border-b-4 border-primary hover:bg-surface-container-low"
                >
                  <span className="material-symbols-outlined !text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                    {activeSaberId === featuredSaber.id && isPlaying ? 'pause_circle' : 'hearing'}
                  </span>
                  <span>Ouvir Trilha Completa</span>
                </button>
                
                <div className="flex -space-x-4 items-center">
                  <div className="w-10 h-10 rounded-full border-2 border-primary bg-tertiary flex items-center justify-center text-on-tertiary text-xs font-black">
                    +12
                  </div>
                </div>
              </div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
