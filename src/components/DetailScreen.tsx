import React, { useState, useEffect, useRef } from 'react';
import { Saber, Testimonial } from '../types';

interface DetailScreenProps {
  saber: Saber;
  testimonials: Testimonial[];
  onSubmitTestimonial: (text: string, isAudio: boolean, audioDuration?: string) => void;
  onBack: () => void;
  activeSaberId: string | null;
  isPlaying: boolean;
  onPlaySaber: (saber: Saber) => void;
  onVote: (voteType: 'hearing' | 'success' | 'fail' | 'protected') => void;
  progressSeconds: number; // Linked directly to playing audio countdown/progress
}

export default function DetailScreen({
  saber,
  testimonials,
  onSubmitTestimonial,
  onBack,
  activeSaberId,
  isPlaying,
  onPlaySaber,
  onVote,
  progressSeconds
}: DetailScreenProps) {
  const [typedText, setTypedText] = useState('');
  const [isRecordingRelato, setIsRecordingRelato] = useState(false);
  const [relatoSeconds, setRelatoSeconds] = useState(0);
  const [relatoTranscript, setRelatoTranscript] = useState('');
  const relatoTimerRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);

  // Filter testimonials relative to this specific elder wisdom ID
  const activeTestimonials = testimonials.filter(t => t.saberId === saber.id);

  // Setup client voice-to-text recognition if available
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'pt-BR';
      
      rec.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            currentTranscript += event.results[i][0].transcript + ' ';
          }
        }
        if (currentTranscript) {
          setRelatoTranscript(prev => (prev + ' ' + currentTranscript).trim());
        }
      };

      recognitionRef.current = rec;
    }
  }, []);

  const triggerHaptic = (pattern: number | number[]) => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {
        // Ignored in sandbox
      }
    }
  };

  const handleToggleRecordRelato = () => {
    if (isRecordingRelato) {
      // Stop
      setIsRecordingRelato(false);
      if (relatoTimerRef.current) {
        clearInterval(relatoTimerRef.current);
        relatoTimerRef.current = null;
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }

      // Commit recorded relato text or simulated content
      const finalRelatoText = relatoTranscript.trim() || "Gostaria de relatar que apliquei essa sabedoria e percebi melhora imediata e profundo respeito.";
      const durationStr = `00:${relatoSeconds.toString().padStart(2, '0')}`;
      
      triggerHaptic(50);
      onSubmitTestimonial(finalRelatoText, true, durationStr);
      setRelatoTranscript('');
      setRelatoSeconds(0);
    } else {
      // Start
      triggerHaptic([100, 50, 100]);
      setIsRecordingRelato(true);
      setRelatoTranscript('');
      setRelatoSeconds(0);

      if (recognitionRef.current) {
        try { recognitionRef.current.start(); } catch (e) {}
      }

      relatoTimerRef.current = window.setInterval(() => {
        setSeconds => setRelatoSeconds(prev => prev + 1);
      }, 1000);
    }
  };

  const handleSendTextRelato = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedText.trim()) return;
    onSubmitTestimonial(typedText.trim(), false);
    setTypedText('');
    triggerHaptic(50);
  };

  // Convert timeline progress ratio
  const isCurrentlyActive = activeSaberId === saber.id;
  const isCurrentlyPlaying = isCurrentlyActive && isPlaying;
  
  // Calculate simulated timeline scrubbing or playback
  const parseTimeToSeconds = (timeStr: string) => {
    const parts = timeStr.split(':');
    return parseInt(parts[0]) * 60 + parseInt(parts[1]);
  };

  const maxDurationSeconds = parseTimeToSeconds(saber.duration);
  const currentSeconds = isCurrentlyActive ? Math.min(progressSeconds, maxDurationSeconds) : 0;
  
  const formatSecs = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const progressPercentage = (currentSeconds / maxDurationSeconds) * 100;

  // Render descriptive elder subheadline
  const getSubheadline = (elderId: string) => {
    if (elderId === 'dona-rosa') return 'Matriarca do Círculo Raízes';
    if (elderId === 'dona-maria') return 'Anciã das Ervas e Chás';
    if (elderId === 'benedito') return 'In Memorian - Guardião Silencioso';
    if (elderId === 'vo-clarice') return 'Líder de Cozinha e Alimentos';
    if (elderId === 'mestre-joao') return 'Mestre de Guardas Crioulas';
    return 'Guardião Ancestral';
  };

  return (
    <div id="detail-screen-root" className="w-full space-y-gutter animate-fade-in pb-20">
      {/* Top Banner Toolbar with interactive Actions */}
      <div className="flex items-center gap-4 bg-surface py-2 sticky top-[64px] z-30 border-b border-outline-variant/30">
        <button 
          onClick={onBack} 
          className="flex items-center justify-center w-12 h-12 rounded-full hover:bg-surface-container-high active:scale-95 duration-100"
          id="detail-back-button"
        >
          <span className="material-symbols-outlined text-primary text-3xl font-bold">arrow_back</span>
        </button>
        <span className="font-sans text-sm font-bold text-secondary uppercase tracking-widest">
          Voltar para a trilha
        </span>
      </div>

      {/* Portrait and Header section */}
      <section className="py-2 flex flex-col items-center text-center gap-4 mt-4 select-none">
        <div className="relative">
          <img 
            src={saber.elderPortrait} 
            alt={saber.elderName}
            referrerPolicy="no-referrer"
            className="w-32 h-32 rounded-full border-4 border-primary-fixed-dim object-cover shadow-sm"
          />
          <div className="absolute bottom-0 right-0 bg-primary p-2 rounded-full border-2 border-surface flex items-center justify-center">
            <span className="material-symbols-outlined text-surface text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
              auto_stories
            </span>
          </div>
        </div>
        
        <div>
          <h2 className="font-sans text-[28px] leading-[36px] font-extrabold text-primary">
            {saber.elderName}
          </h2>
          <p className="font-sans text-sm text-secondary uppercase font-bold tracking-widest mt-1">
            {getSubheadline(saber.id)}
          </p>
        </div>
      </section>

      {/* Specific circle restriction block (Lock visual notice) */}
      {saber.restricted && (
        <div 
          className="p-4 bg-tertiary-container text-on-tertiary-container rounded-xl flex items-center gap-4 border-2 border-tertiary leading-[1.3] shadow-inner select-none"
          id="restricted-notice"
        >
          <span className="material-symbols-outlined text-3xl text-neutral">lock</span>
          <p className="font-sans text-sm font-bold">
            Este saber é precioso e circula apenas entre membros confiáveis deste círculo.
          </p>
        </div>
      )}

      {/* Central Wisdom Content & Player Box */}
      <article className="bg-surface-container-low rounded-2xl border-2 border-outline-variant overflow-hidden shadow-sm">
        <div className="p-6">
          <h3 className="font-sans text-2xl font-black mb-4 text-primary">
            {saber.title}
          </h3>
          <p className="font-sans text-[22px] leading-[32px] text-on-surface-variant leading-relaxed italic">
            {saber.content}
          </p>
        </div>

        {/* Dynamic Timeline Player */}
        <div className="px-6 pb-8">
          <div className="bg-surface-container-high rounded-3xl p-4 flex items-center gap-6 border border-outline-variant">
            {/* Play trigger */}
            <button 
              onClick={() => onPlaySaber(saber)}
              id="detail-player-play-btn"
              className={`w-[80px] h-[80px] rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-all inner-shadow ${
                isCurrentlyPlaying ? 'bg-secondary text-on-secondary' : 'bg-primary text-on-primary'
              }`}
            >
              <span className="material-symbols-outlined text-4xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                {isCurrentlyPlaying ? 'pause' : 'play_arrow'}
              </span>
            </button>
            
            {/* Live progress and timer details */}
            <div className="flex-1 flex flex-col gap-2">
              <div 
                className="h-4 bg-surface-variant rounded-full overflow-hidden relative cursor-pointer"
                id="progressBarTrack"
              >
                <div 
                  className="h-full bg-secondary-container rounded-full duration-150"
                  style={{ width: `${progressPercentage}%` }}
                ></div>
              </div>
              <div className="flex justify-between font-sans text-sm font-bold text-primary">
                <span>{formatSecs(currentSeconds)}</span>
                <span>{saber.duration}</span>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Interactive Nodes: Testimonial Counters buttons */}
      <section className="space-y-6">
        <h4 className="font-sans text-[24px] font-bold text-primary flex items-center gap-3">
          <span className="material-symbols-outlined text-primary">forum</span>
          Testemunhas do Círculo
        </h4>

        {/* 2x2 grid of responsive buttons that lets users click & increment real counters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button 
            onClick={() => { triggerHaptic(10); onVote('hearing'); }}
            className="h-16 flex items-center justify-between px-6 bg-surface-container rounded-2xl border-2 border-outline-variant hover:bg-surface-container-highest transition-all active:scale-95 inner-shadow text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-primary text-2xl">hearing</span>
              <span className="font-sans text-sm font-bold text-on-surface">Já ouvi esta história</span>
            </div>
            <span className="bg-primary/10 text-primary font-black px-3 py-1 rounded-full text-xs">
              {saber.hearingVotes}
            </span>
          </button>

          <button 
            onClick={() => { triggerHaptic(10); onVote('success'); }}
            className="h-16 flex items-center justify-between px-6 bg-surface-container rounded-2xl border-2 border-outline-variant hover:bg-surface-container-highest transition-all active:scale-95 inner-shadow text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-secondary text-2xl">potted_plant</span>
              <span className="font-sans text-sm font-bold text-on-surface">Apliquei e deu certo</span>
            </div>
            <span className="bg-secondary/10 text-secondary font-black px-3 py-1 rounded-full text-xs">
              {saber.successVotes}
            </span>
          </button>

          <button 
            onClick={() => { triggerHaptic(10); onVote('fail'); }}
            className="h-16 flex items-center justify-between px-6 bg-surface-container rounded-2xl border-2 border-outline-variant hover:bg-surface-container-highest transition-all active:scale-95 inner-shadow text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-error text-2xl">eco</span>
              <span className="font-sans text-sm font-bold text-on-surface">Tentei mas não deu certo</span>
            </div>
            <span className="bg-error/10 text-error font-black px-3 py-1 rounded-full text-xs">
              {saber.failVotes}
            </span>
          </button>

          <button 
            onClick={() => { triggerHaptic(10); onVote('protected'); }}
            className="h-16 flex items-center justify-between px-6 bg-surface-container rounded-2xl border-2 border-outline-variant hover:bg-surface-container-highest transition-all active:scale-95 inner-shadow text-left"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-tertiary text-2xl">pan_tool</span>
              <span className="font-sans text-sm font-bold text-on-surface">É sagrado e protegido</span>
            </div>
            <span className="bg-tertiary/20 text-tertiary font-black px-3 py-1 rounded-full text-xs">
              {saber.protectedVotes}
            </span>
          </button>
        </div>

        {/* List of custom testimonials left by community */}
        <div className="space-y-4 pt-2">
          {activeTestimonials.map((t) => (
            <div key={t.id} className="bg-surface-bright border border-outline-variant rounded-2xl p-5 shadow-sm space-y-2">
              <div className="flex justify-between items-center select-none">
                <span className="font-sans text-sm font-bold text-primary flex items-center gap-2">
                  <span className="material-symbols-outlined !text-lg">person</span>
                  {t.speakerName}
                </span>
                <span className="text-xs text-on-surface-variant font-mono">{t.timestamp}</span>
              </div>
              <p className="font-sans text-md text-on-surface-variant leading-relaxed">"{t.text}"</p>
              {t.isAudio && (
                <div className="flex items-center gap-2 bg-surface-container p-2 rounded-xl border border-outline-variant/40 mt-3 max-w-xs cursor-pointer active:scale-95 transition-transform">
                  <span className="material-symbols-outlined text-secondary">play_circle</span>
                  <span className="text-xs font-bold text-secondary">Ouvir áudio relato ({t.audioDuration})</span>
                </div>
              )}
            </div>
          ))}
          
          {activeTestimonials.length === 0 && (
            <p className="text-center font-sans text-sm text-on-surface-variant italic py-4">
              Ainda não há relatos escritos para este saber. Seja o primeiro a relatar!
            </p>
          )}
        </div>
      </section>

      {/* Relato Form Area */}
      <section className="bg-surface-bright rounded-2xl border-4 border-dashed border-primary-fixed-dim p-6 md:p-8 space-y-6">
        <div className="text-center select-none">
          <h4 className="font-sans text-xl font-bold text-primary">Deixe seu relato</h4>
          <p className="font-sans text-sm text-on-surface-variant mt-1">
            Conte como este ensinamento tocou sua vida. Seu relato ajuda o círculo.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          {/* Microphone priority voice capture relato and recording timer */}
          <button 
            type="button"
            onClick={handleToggleRecordRelato}
            id="relato-mic-active-btn"
            className={`w-full flex flex-col items-center justify-center gap-3 p-6 rounded-3xl transition-all shadow-md active:scale-[0.98] ${
              isRecordingRelato 
                ? 'bg-error text-on-error animate-pulse' 
                : 'bg-primary-container text-on-primary-container hover:bg-primary-fixed-dim'
            }`}
          >
            <span className="material-symbols-outlined text-5xl" style={{ fontVariationSettings: "'FILL' 1" }}>
              {isRecordingRelato ? 'stop' : 'mic'}
            </span>
            <span className="font-sans text-md font-bold">
              {isRecordingRelato ? `Parar Gravação (${formatSecs(relatoSeconds)})` : 'Gravar meu relato por voz'}
            </span>
          </button>

          {isRecordingRelato && relatoTranscript && (
            <div className="bg-surface-container border border-outline-variant p-4 rounded-xl text-center font-sans text-sm italic">
              "{relatoTranscript}"
            </div>
          )}

          {/* Standard Text area alternative input format */}
          <form onSubmit={handleSendTextRelato} className="space-y-4">
            <div className="relative">
              <textarea 
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                disabled={isRecordingRelato}
                className="w-full bg-surface-container-lowest border-2 border-outline-variant rounded-xl p-4 font-sans text-md min-h-[100px] focus:outline-none focus:ring-4 focus:ring-primary-fixed focus:border-primary transition-all placeholder:text-outline-variant"
                placeholder="Ou escreva seu relato aqui com calma se preferir..."
              ></textarea>
            </div>
            
            <button
              type="submit"
              disabled={isRecordingRelato || !typedText.trim()}
              className="w-full h-[52px] bg-secondary text-white rounded-xl font-sans text-sm font-bold active:scale-[0.98] transition-transform flex items-center justify-center gap-2 hover:bg-secondary/95 disabled:bg-outline disabled:text-outline-variant disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined">send</span>
              <span>Enviar relato escrito</span>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
