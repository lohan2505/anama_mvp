import React, { useState, useEffect, useRef } from 'react';
import { Saber, Testimonial, ActiveTab, AppState } from './types';
import { INITIAL_SABERES, INITIAL_TESTIMONIALS } from './data';
import Onboarding from './components/Onboarding';
import TrailScreen from './components/TrailScreen';
import DetailScreen from './components/DetailScreen';
import GuardScreen from './components/GuardScreen';

export default function App() {
  // State from LocalStorage or default
  const [appState, setAppState] = useState<AppState>(() => {
    const saved = localStorage.getItem('anama_state');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {
      isMourning: false,
      activeSaberId: 'dona-rosa', // default loaded wisdom
      isPlaying: false,
      activeTab: 'trilha',
      onboardingCompleted: false, // will ask for commitment signature first
      filterCategory: 'todos',
      viewingSaberId: null,
      role: 'member', // Roles: member, guardian
      userName: ''
    };
  });

  const [saberes, setSaberes] = useState<Saber[]>(() => {
    const saved = localStorage.getItem('anama_saberes');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return INITIAL_SABERES;
  });

  const [testimonials, setTestimonials] = useState<Testimonial[]>(() => {
    const saved = localStorage.getItem('anama_testimonials');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return INITIAL_TESTIMONIALS;
  });

  // Global progress seconds for loaded audio
  const [progressSeconds, setProgressSeconds] = useState(0);
  const audioTimerRef = useRef<number | null>(null);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem('anama_state', JSON.stringify(appState));
  }, [appState]);

  useEffect(() => {
    localStorage.setItem('anama_saberes', JSON.stringify(saberes));
  }, [saberes]);

  useEffect(() => {
    localStorage.setItem('anama_testimonials', JSON.stringify(testimonials));
  }, [testimonials]);

  // Handle Voice playback synthesis on active selection changes
  useEffect(() => {
    if (appState.isPlaying) {
      // Find active content
      const activeSaber = saberes.find(s => s.id === appState.activeSaberId);
      if (activeSaber) {
        // Cancel outstanding talk
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(activeSaber.audioText);
        utterance.lang = 'pt-BR';
        utterance.rate = 1.0;
        utterance.pitch = 0.95; // slightly deeper voice for cozy ancient vibe
        
        utterance.onend = () => {
          setAppState(prev => ({ ...prev, isPlaying: false }));
          if (audioTimerRef.current) {
            clearInterval(audioTimerRef.current);
            audioTimerRef.current = null;
          }
          setProgressSeconds(0);
        };

        utterance.onerror = (e) => {
          console.warn("Speech synthesis halted:", e);
          // Just simulate timing in case of frame-block or mute errors
        };

        speechUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);

        // Start countdown progress seconds ticker
        if (audioTimerRef.current) clearInterval(audioTimerRef.current);
        audioTimerRef.current = window.setInterval(() => {
          setProgressSeconds(prev => prev + 1);
        }, 1000);
      }
    } else {
      window.speechSynthesis.cancel();
      if (audioTimerRef.current) {
        clearInterval(audioTimerRef.current);
        audioTimerRef.current = null;
      }
    }

    return () => {
      window.speechSynthesis.cancel();
      if (audioTimerRef.current) {
        clearInterval(audioTimerRef.current);
      }
    };
  }, [appState.isPlaying, appState.activeSaberId]);

  // Support responsive luto class changes on document html element
  useEffect(() => {
    const classContainer = document.body;
    if (appState.isMourning) {
      classContainer.classList.add('ritual-mode');
    } else {
      classContainer.classList.remove('ritual-mode');
    }
  }, [appState.isMourning]);

  const triggerHaptic = (n: number) => {
    if ('vibrate' in navigator) {
      try { navigator.vibrate(n); } catch(e) {}
    }
  };

  const activeSaber = saberes.find(s => s.id === appState.activeSaberId);

  // Active navigation select tab trigger
  const handleTabChange = (tab: ActiveTab) => {
    triggerHaptic(20);
    setAppState(prev => ({
      ...prev,
      activeTab: tab,
      // If navigating, close details unless they are staying on trail or home
      viewingSaberId: tab === 'trilha' ? prev.viewingSaberId : null
    }));
  };

  // Onboarding completor callback
  const handleOnboardingComplete = (userName: string, signatureAudioBlob: Blob | null, signatureTranscript: string) => {
    triggerHaptic(60);
    setAppState(prev => ({
      ...prev,
      onboardingCompleted: true,
      userName: userName,
      activeTab: 'trilha' // auto go to trail screen
    }));

    // Optionally append user's onboarding signature commitment as a testimonial on Mestre João's featured item
    const newSigTestimonial: Testimonial = {
      id: `sig-${Date.now()}`,
      saberId: 'mestre-joao',
      speakerName: userName,
      text: signatureTranscript,
      timestamp: "Recém Assinado",
      isAudio: !!signatureAudioBlob,
      audioDuration: "00:15"
    };

    setTestimonials(prev => [newSigTestimonial, ...prev]);
  };

  // Play wisdom action
  const handlePlaySaber = (saber: Saber) => {
    triggerHaptic(30);
    setAppState(prev => {
      const isSame = prev.activeSaberId === saber.id;
      if (isSame) {
        // Just toggle play-pause
        return {
          ...prev,
          isPlaying: !prev.isPlaying
        };
      } else {
        // Reset timers on new selection and play
        setProgressSeconds(0);
        return {
          ...prev,
          activeSaberId: saber.id,
          isPlaying: true
        };
      }
    });
  };

  // Open detailing view card
  const handleOpenSaberDetail = (id: string) => {
    triggerHaptic(20);
    setAppState(prev => ({
      ...prev,
      viewingSaberId: id,
      // Change active loaded track on drilldown so player loads Rosa or other selected right away
      activeSaberId: id
    }));
  };

  // Submit dynamic relato testimonial inside card
  const handleSubmitTestimonial = (text: string, isAudio: boolean, audioDuration?: string) => {
    const idSaber = appState.viewingSaberId || 'dona-rosa';
    const newTestimonial: Testimonial = {
      id: `relato-${Date.now()}`,
      saberId: idSaber,
      speakerName: appState.userName || 'Membro do Círculo',
      text: text,
      timestamp: 'Agora mesmo',
      isAudio: isAudio,
      audioDuration: audioDuration
    };

    setTestimonials(prev => [newTestimonial, ...prev]);

    // Also increment standard rating counts in the wisdom card matching user interaction
    setSaberes(prev => prev.map(s => {
      if (s.id === idSaber) {
        return {
          ...s,
          hearingVotes: s.hearingVotes + 1
        };
      }
      return s;
    }));
  };

  // Handles votes inside detail card
  const handleVoteSaber = (voteType: 'hearing' | 'success' | 'fail' | 'protected') => {
    const idSaber = appState.viewingSaberId || 'dona-rosa';
    setSaberes(prev => prev.map(s => {
      if (s.id === idSaber) {
        return {
          ...s,
          hearingVotes: voteType === 'hearing' ? s.hearingVotes + 1 : s.hearingVotes,
          successVotes: voteType === 'success' ? s.successVotes + 1 : s.successVotes,
          failVotes: voteType === 'fail' ? s.failVotes + 1 : s.failVotes,
          protectedVotes: voteType === 'protected' ? s.protectedVotes + 1 : s.protectedVotes,
        };
      }
      return s;
    }));
  };

  // Add new dictated wisdom from Guardian mode
  const handleAddSaber = (newSaber: Saber) => {
    setSaberes(prev => [newSaber, ...prev]);
    // Auto load & play newly dictated ancestral wisdom
    setAppState(prev => ({
      ...prev,
      activeSaberId: newSaber.id,
      isPlaying: true,
      activeTab: 'trilha' // return to trail screen
    }));
    setProgressSeconds(0);
  };

  // Curation approvals
  const handleApproveSaber = (id: string) => {
    setSaberes(prev => prev.map(s => {
      if (s.id === id) {
        return {
          ...s,
          approved: true,
          needsReview: false
        };
      }
      return s;
    }));
  };

  // Deletions
  const handleDeleteSaber = (id: string) => {
    setSaberes(prev => prev.filter(s => s.id !== id));
  };

  // Mourning activation
  const handleToggleMourning = () => {
    setAppState(prev => ({
      ...prev,
      isMourning: !prev.isMourning
    }));
  };

  // Reset or clear app variables for demonstration
  const handleResetData = () => {
    if (confirm("Gostaria de restabelecer o aplicativo aos valores originais do ciclo de saberes?")) {
      localStorage.clear();
      window.location.reload();
    }
  };

  // Prompt commitment onboarding signature
  if (!appState.onboardingCompleted && appState.activeTab !== 'perfil') {
    return (
      <Onboarding 
        onComplete={handleOnboardingComplete}
      />
    );
  }

  return (
    <div className="bg-background text-on-surface font-sans min-h-screen pb-36 relative select-text">
      {/* Paper design texture overlay */}
      <div className="fixed inset-0 bg-grain z-0 pointer-events-none"></div>

      {/* Mourning (Luto) Global notification banner */}
      {appState.isMourning && (
        <div className="bg-inverse-surface text-inverse-on-surface text-xs font-bold font-mono tracking-widest text-center py-2 px-margin-mobile relative z-50 border-b border-white/10 uppercase select-none transition-all">
          ● Círculo em Recolhimento de Luto ● Honrando a partida de nossos ancestrais
        </div>
      )}

      {/* Top Header App Bar (Matches Visual 1/3/4) */}
      <header className="fixed top-0 w-full z-40 flex justify-between items-center px-margin-mobile h-touch-target-min bg-surface dark:bg-surface-dim border-b-2 border-outline-variant shadow-xs">
        <div className="flex items-center gap-4">
          <h1 
            onClick={() => handleTabChange('trilha')}
            className="font-sans text-[32px] leading-[40px] font-black text-primary select-none cursor-pointer tracking-tight"
          >
            Anama
          </h1>
          {appState.role === 'guardian' && (
            <span className="bg-primary-container text-on-primary-container font-mono text-[10px] font-bold px-2 py-0.5 rounded-full select-none">
              GUARDIÃ
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Audio volume test voice trigger */}
          <button 
            type="button"
            onClick={() => {
              triggerHaptic(30);
              const testMsg = new SpeechSynthesisUtterance("Bem-vindo ao círculo Anama de sabedoria.");
              testMsg.lang = "pt-BR";
              window.speechSynthesis.speak(testMsg);
            }}
            title="Testar voz sintética"
            className="w-12 h-12 rounded-full flex items-center justify-center text-primary hover:bg-surface-container-high transition-transform active:scale-95 duration-100"
          >
            <span className="material-symbols-outlined font-black">volume_up</span>
          </button>
        </div>
      </header>

      {/* Main Container viewport */}
      <main className="pt-24 px-margin-mobile max-w-4xl mx-auto relative z-10">
        
        {/* VIEW 1: Wisdom detail screen drilldown (e.g. Dona Rosa visual layout) */}
        {appState.viewingSaberId ? (
          (() => {
            const currentDetailSaber = saberes.find(s => s.id === appState.viewingSaberId) || saberes[0];
            return (
              <DetailSaberWrapper 
                saber={currentDetailSaber}
                testimonials={testimonials}
                onSubmit={handleSubmitTestimonial}
                onVote={handleVoteSaber}
                activeSaberId={appState.activeSaberId}
                isPlaying={appState.isPlaying}
                onPlay={handlePlaySaber}
                progressSeconds={progressSeconds}
                onBack={() => {
                  setAppState(prev => ({ ...prev, viewingSaberId: null }));
                }}
              />
            );
          })()
        ) : (
          /* VIEW 2-4: Standard Tab Views based on global tab switcher state */
          <div>
            {appState.activeTab === 'trilha' && (
              <TrailScreen 
                saberes={saberes}
                activeSaberId={appState.activeSaberId}
                isPlaying={appState.isPlaying}
                filterCategory={appState.filterCategory}
                onFilterChange={(cat) => setAppState(prev => ({ ...prev, filterCategory: cat }))}
                onSelectSaber={(id) => setAppState(prev => ({ ...prev, activeSaberId: id }))}
                onPlaySaber={handlePlaySaber}
                onOpenSaberDetail={handleOpenSaberDetail}
              />
            )}

            {appState.activeTab === 'gravar' && (
              <div className="max-w-md mx-auto py-4">
                {/* User can re-record onboarding signature or personal commitment */}
                <span className="text-sm font-bold uppercase tracking-widest text-primary text-center block mb-4">
                  Sua Assinatura Cultural no Círculo
                </span>
                <Onboarding 
                  onComplete={(name, blob, transcript) => {
                    handleOnboardingComplete(name, blob, transcript);
                  }}
                />
              </div>
            )}

            {appState.activeTab === 'inicio' && (
              <div className="space-y-6 select-text max-w-xl mx-auto py-4 text-center">
                <div className="relative inline-block my-4">
                  <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center border-2 border-primary/30 mx-auto">
                    <span className="material-symbols-outlined text-4xl text-primary font-bold">family_restroom</span>
                  </div>
                </div>
                <h2 className="font-sans text-[28px] leading-[36px] font-bold text-primary">Bem-vindo à Sombra do Círculo</h2>
                <p className="font-sans text-body-lg text-on-surface-variant leading-relaxed">
                  "No círculo Anama, cada palavra falada é uma semente carregada de vida, e cada silêncio é a terra que a abriga."
                </p>
                <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-6 text-left space-y-4">
                  <h3 className="font-sans text-sm font-black uppercase tracking-wider text-secondary">Seu Status no Círculo</h3>
                  {appState.userName ? (
                    <div className="space-y-1">
                      <p className="font-sans text-md text-[#1b1d0e] font-bold">Identidade: {appState.userName}</p>
                      <p className="text-xs text-on-surface-variant font-mono">Assinatura Cultural: Gravada com respeito e guardada privada.</p>
                    </div>
                  ) : (
                    <p className="text-xs text-on-surface-variant">Você ainda não gravou sua identidade no círculo.</p>
                  )}
                  
                  <div className="pt-2">
                    <button 
                      onClick={() => handleTabChange('trilha')}
                      className="w-full h-12 bg-primary text-white rounded-xl font-bold text-sm shadow-sm hover:bg-primary/95 active:scale-95 duration-100"
                    >
                      Acessar Trilha de Saberes
                    </button>
                  </div>
                </div>
              </div>
            )}

            {appState.activeTab === 'perfil' && (
              <div className="space-y-6 max-w-md mx-auto py-4">
                <div className="bg-surface-container border-2 border-outline-variant p-6 rounded-2xl space-y-4 select-none">
                  <h2 className="font-sans text-[24px] font-black text-primary">Configuração e Papéis</h2>
                  <p className="font-sans text-sm text-on-surface-variant leading-relaxed">
                    Aqui você pode alternar facilmente entre o papel de **Ouvinte** (Membro) e **Guardião do Tráfego** (Admin) para inspecionar, revisar ou aprovar novos relatos.
                  </p>

                  <div className="space-y-3 pt-2">
                    <button 
                      onClick={() => {
                        triggerHaptic(50);
                        setAppState(prev => ({ ...prev, role: 'member' }));
                      }}
                      className={`w-full py-4 rounded-xl font-sans text-sm font-bold border-b-4 flex items-center justify-center gap-3 active:scale-95 duration-100 ${
                        appState.role === 'member'
                          ? 'bg-primary text-white border-on-primary-fixed-variant'
                          : 'bg-surface-bright text-primary border-outline-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined">diversity_1</span>
                      <span>Modo Ouvinte (Membro Comum)</span>
                    </button>

                    <button 
                      onClick={() => {
                        triggerHaptic(50);
                        setAppState(prev => ({ ...prev, role: 'guardian' }));
                      }}
                      className={`w-full py-4 rounded-xl font-sans text-sm font-bold border-b-4 flex items-center justify-center gap-3 active:scale-95 duration-100 ${
                        appState.role === 'guardian'
                          ? 'bg-secondary text-white border-on-secondary-fixed-variant'
                          : 'bg-surface-bright text-secondary border-outline-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined">shield_person</span>
                      <span>Modo Guardiã (Painel e Curadoria)</span>
                    </button>
                  </div>
                </div>

                {/* Guardian View nested in case tab profile and role is chosen */}
                {appState.role === 'guardian' && (
                  <GuardScreen 
                    saberes={saberes}
                    onAddSaber={handleAddSaber}
                    onApproveSaber={handleApproveSaber}
                    onDeleteSaber={handleDeleteSaber}
                    isMourning={appState.isMourning}
                    onToggleMourning={handleToggleMourning}
                  />
                )}

                {/* Reset button list */}
                <div className="pt-6 border-t border-outline-variant select-none">
                  <button 
                    onClick={handleResetData}
                    className="w-full py-4 bg-outline-variant/30 text-error hover:bg-error-container/20 duration-100 font-bold border border-outline/30 rounded-xl font-sans text-xs"
                  >
                    Restabelecer Valores Originais da Trilha
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* GLOBAL BACKGROUND AUDIO PLAYER SHEET (Across Bottom - Screen 1/3 Compliant) */}
      {activeSaber && (
        <div className="fixed bottom-0 left-0 w-full z-[45] bg-surface-container dark:bg-surface-container-high border-t-4 border-primary-container shadow-2xl pt-2 pb-4 px-4 flex flex-col gap-2 select-none">
          {/* Live Wave Animation if currently active playing */}
          <div className="flex items-end justify-center gap-1 h-8 px-margin-mobile">
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '4px', animationDelay: '0.1s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '14px', animationDelay: '0.3s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '8px', animationDelay: '0.2s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '18px', animationDelay: '0.4s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '5px', animationDelay: '0.1s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '22px', animationDelay: '0.5s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '10px', animationDelay: '0.2s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '15px', animationDelay: '0.3s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '20px', animationDelay: '0.6s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '6px', animationDelay: '0.2s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
            <div className="w-[4px] bg-primary rounded-full audio-wave-bar" style={{ height: '12px', animationDelay: '0.4s', animationPlayState: appState.isPlaying ? 'running' : 'paused' }}></div>
          </div>

          <div className="flex justify-around items-center h-16 max-w-xl mx-auto w-full relative">
            {/* INICIO */}
            <button 
              onClick={() => handleTabChange('inicio')}
              className={`flex flex-col items-center justify-center transition-colors rounded-full w-16 h-16 ${
                appState.activeTab === 'inicio' ? 'text-primary' : 'text-on-surface-variant hover:bg-primary-fixed-dim'
              }`}
            >
              <span className="material-symbols-outlined text-[28px] font-bold">home</span>
              <span className="font-sans text-[11px] font-extrabold">Início</span>
            </button>

            {/* MAIN CENTRAL FLOAT PLAY */}
            <button 
              onClick={() => handlePlaySaber(activeSaber)}
              title={appState.isPlaying ? "Pausar sabedoria" : "Ouvir sabedoria"}
              className="flex flex-col items-center justify-center bg-secondary-container text-on-secondary-container rounded-full w-20 h-20 -mt-10 border-4 border-surface shadow-2xl active:scale-95 duration-100 relative z-50 hover:bg-secondary"
            >
              <span className="material-symbols-outlined text-5xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                {appState.isPlaying ? 'pause_circle' : 'play_circle'}
              </span>
            </button>

            {/* TRILHA */}
            <button 
              onClick={() => handleTabChange('trilha')}
              className={`flex flex-col items-center justify-center transition-colors rounded-full w-16 h-16 ${
                appState.activeTab === 'trilha' && !appState.viewingSaberId ? 'text-primary' : 'text-on-surface-variant hover:bg-primary-fixed-dim'
              }`}
            >
              <span className="material-symbols-outlined text-[28px] font-bold font-variation-settings: 'FILL' 1">map</span>
              <span className="font-sans text-[11px] font-extrabold">Trilha</span>
            </button>

            {/* PERFIL (Role swap or Curador controls) */}
            <button 
              onClick={() => handleTabChange('perfil')}
              className={`flex flex-col items-center justify-center transition-colors rounded-full w-16 h-16 ${
                appState.activeTab === 'perfil' ? 'text-primary' : 'text-on-surface-variant hover:bg-primary-fixed-dim'
              }`}
            >
              <span className="material-symbols-outlined text-[28px] font-bold">person</span>
              <span className="font-sans text-[11px] font-extrabold">Perfil</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Subordinate detailed wrapper layout matching visuals and callbacks perfectly
interface DetailSaberWrapperProps {
  saber: Saber;
  testimonials: Testimonial[];
  onSubmit: (text: string, isAudio: boolean, audioDuration?: string) => void;
  onVote: (voteType: 'hearing' | 'success' | 'fail' | 'protected') => void;
  activeSaberId: string | null;
  isPlaying: boolean;
  onPlay: (saber: Saber) => void;
  progressSeconds: number;
  onBack: () => void;
}

function DetailSaberWrapper({
  saber,
  testimonials,
  onSubmit,
  onVote,
  activeSaberId,
  isPlaying,
  onPlay,
  progressSeconds,
  onBack
}: DetailSaberWrapperProps) {
  return (
    <DetailScreen 
      saber={saber}
      testimonials={testimonials}
      onSubmitTestimonial={onSubmit}
      onVote={onVote}
      onBack={onBack}
      activeSaberId={activeSaberId}
      isPlaying={isPlaying}
      onPlaySaber={onPlay}
      progressSeconds={progressSeconds}
    />
  );
}
