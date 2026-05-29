import React, { useState, useEffect, useRef } from 'react';
import { Saber } from '../types';

interface GuardScreenProps {
  saberes: Saber[];
  onAddSaber: (saber: Saber) => void;
  onApproveSaber: (id: string) => void;
  onDeleteSaber: (id: string) => void;
  isMourning: boolean;
  onToggleMourning: () => void;
}

export default function GuardScreen({
  saberes,
  onAddSaber,
  onApproveSaber,
  onDeleteSaber,
  isMourning,
  onToggleMourning
}: GuardScreenProps) {
  // Filters to find items that require review (approved: false)
  const pendingSaberes = saberes.filter(s => !s.approved);
  
  // States for recording assisted wisdom
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recTranscript, setRecTranscript] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Assisted wisdom form details
  const [formData, setFormData] = useState({
    title: '',
    elderName: '',
    category: 'Saúde' as 'Família' | 'Saúde' | 'Histórias',
    status: 'Viva' as 'Viva' | 'Falecido',
    location: '',
    tagsStr: '',
    content: '',
    restricted: false
  });

  // State for active pending item under review modal
  const [reviewSaber, setReviewSaber] = useState<Saber | null>(null);

  const recTimerRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);

  // Setup client SpeechRecognition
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
          setRecTranscript(prev => (prev + ' ' + currentTranscript).trim());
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
        // Ignored
      }
    }
  };

  const handleToggleRecord = () => {
    if (isRecording) {
      // Stop
      setIsRecording(false);
      if (recTimerRef.current) {
        clearInterval(recTimerRef.current);
        recTimerRef.current = null;
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }

      // Prepopulate form text with transcription
      const finalContent = recTranscript.trim() || "A terra nos fala devagar através das folhas rasteiras. O orvalho da madrugada é sagrado para lavar feridas difíceis de fechar.";
      setFormData(prev => ({
        ...prev,
        content: finalContent
      }));
      
      triggerHaptic(50);
      setShowAddForm(true);
    } else {
      // Start
      triggerHaptic([100, 50, 100]);
      setIsRecording(true);
      setRecTranscript('');
      setRecSeconds(0);
      setShowAddForm(false);

      if (recognitionRef.current) {
        try { recognitionRef.current.start(); } catch (e) {}
      }

      recTimerRef.current = window.setInterval(() => {
        setRecSeconds(prev => prev + 1);
      }, 1000);
    }
  };

  const handleSaveSaber = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.elderName.trim()) return;

    // Pick avatar relative to elder gender or preselected default
    const preselectedAvatars = [
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDy8ieEgNB8d5ifZisPhcZxLK46aAAcXFalfhTReJCp4Rjn7w9DO03BBTyYlA4XaiHVGupNy8oGn-v2bWL5SQYVw-eNNLnK0ky6bp-1-41iIcFQAG0kvNtzqY4PZ67zlwPKJre2AgzjrRTwzBxF-Z21va0FHmMBLuiwp38arQi4Igb3t3HhwZ7-Bg0MttsE1WdM1Dv5kec3xt5rVtbCw7pGIdjbku5mTTUXgCSdfFABUPE3naldS37b8bYC0I88hgZlvyujaDMQ42E",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuDXWP3WiEPGnaVCvyUo2VNtXQyh1NRLzp-vX60_SHJJYBwNqMXSgVbgUND6yyY3vznf_43PehZZTHVeSWjrEmIvlsylP_HjsWJR0jVnQJfDTu1TxKvN9bdEgilYeTjbB_62klhz1MT8mu0xU1Eu0Z31GYfSBRvx6xHXG1wxNI3LKpfEXEe9cb9PUQixqGySkKgO5mkF3zu8Yzuwuxgu_FPTzT2qAiYZweh-5OKTUpJaz-PaH-l5ayz_JaLzQf1zL4oK8aexXwAzu-w",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuB0IO9Lz79HTSKliqp4YdXf7-b2iWKZD95oj2Hrv0x7Zbp2oFjJ7b8t946HxR9h7waWeoFUCD73XwiJ5ESETRLdXvrxEYyo6240g84IDHAA7mN92QsUl8fY-7q9yA3IBS8hFEXcCkvLecSUuU2vDItUc-h0A8oAH9wOnx81BsIBpRTvgtQkNSgYrANDnlhPqxnI3zDeanySo7JVRIUB9E1EA56mLQ3VTghfrzGquaH89jwt_QtEvC3KhPPM96KZgRhFIKRbyOw9AJM",
      "https://lh3.googleusercontent.com/aida-public/AB6AXuAF-Q4w48eykjitCsqZaP6J0kPBPwBl576NVm1jCthdeLoGhnRxg0V_4nV7DgErmItXmqQVtYwv8eDt7UkkVSsWIjXzekgDFWUbJcOojQGpmkTXgD_ovk55_TA0nFeuv1Hpwe9VL4101Qi-goy7dMJU4mhsfjEv_KkfzXTN_6h4cBXc-uH_yS6cSjdiDXlETZDBoDdPK0YHG3mmEL2lSgtNTII83RdR63dZ5-RRSN7TAqEQPybIr5j4h7OOe2SDViioBFKxMFOyIsI"
    ];

    const randomAvatar = preselectedAvatars[Math.floor(Math.random() * preselectedAvatars.length)];

    const newSaber: Saber = {
      id: `saber-${Date.now()}`,
      title: formData.title.trim(),
      elderName: formData.elderName.trim(),
      elderPortrait: randomAvatar,
      category: formData.category,
      content: formData.content.trim() || 'Sem conteúdo',
      status: formData.status,
      location: formData.location.trim() || 'Comunidade Anama',
      tags: formData.tagsStr.split(',').map(t => t.trim()).filter(Boolean),
      approved: true, // Approved immediately because this is initiated by a guardian!
      needsReview: false,
      duration: `${Math.floor(recSeconds / 60).toString().padStart(2, '0')}:${(recSeconds % 60).toString().padStart(2, '0')}` || '01:30',
      audioText: formData.content.trim(),
      hearingVotes: 0,
      successVotes: 0,
      failVotes: 0,
      protectedVotes: 0,
      restricted: formData.restricted
    };

    onAddSaber(newSaber);
    triggerHaptic([100, 50, 100]);

    // Reset Form
    setFormData({
      title: '',
      elderName: '',
      category: 'Saúde',
      status: 'Viva',
      location: '',
      tagsStr: '',
      content: '',
      restricted: false
    });
    setRecSeconds(0);
    setRecTranscript('');
    setShowAddForm(false);
  };

  const handleRitualToggle = () => {
    if (!isMourning) {
      if (confirm("Tem certeza que deseja iniciar o Ritual de Despedida? A interface entrará em estado sóbrio e silencioso (tons cinzas) por 7 dias em respeito à memória ancestral.")) {
        onToggleMourning();
        triggerHaptic([100, 100, 100]);
      }
    } else {
      if (confirm("Gostaria de concluir o tempo de recolhimento ritual e restabelecer as cores normais da comunidade?")) {
        onToggleMourning();
        triggerHaptic(50);
      }
    }
  };

  const formatSecs = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div id="guard-screen-root" className="w-full space-y-gutter animate-fade-in pb-16">
      {/* Welcome Section */}
      <section className="mb-8 select-none">
        <h2 className="font-sans text-[32px] leading-10 font-bold text-primary mb-2">Painel de Guarda</h2>
        <p className="font-sans text-body-lg text-on-surface-variant text-[22px]">
          Bem-vinda, Guardiã. Sua presença cuidadosa mantém viva a chama e o respeito aos nossos anciãos.
        </p>
      </section>

      {/* Assisted dictation content creator card */}
      <section className="bg-surface-container-low border-2 border-outline-variant rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-secondary">mic</span>
          <h3 className="font-sans text-sm font-bold uppercase tracking-widest text-secondary">Gravação Assistida</h3>
        </div>

        <div className="bg-surface-bright rounded-2xl p-6 md:p-8 flex flex-col items-center justify-center text-center space-y-6 border-2 border-dashed border-outline-variant">
          {/* Animated wave loops */}
          {isRecording && (
            <div className="flex items-end gap-1 h-12" id="recording-indicator">
              <div className="w-2 h-8 bg-primary rounded-full audio-wave-bar" style={{ animationDelay: '0s' }}></div>
              <div className="w-2 h-12 bg-primary rounded-full audio-wave-bar" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-2 h-10 bg-primary rounded-full audio-wave-bar" style={{ animationDelay: '0.4s' }}></div>
              <div className="w-2 h-14 bg-primary rounded-full audio-wave-bar" style={{ animationDelay: '0.6s' }}></div>
            </div>
          )}

          <button 
            type="button"
            onClick={handleToggleRecord}
            id="assisted-mic-btn"
            className={`w-24 h-24 rounded-full shadow-lg flex items-center justify-center transition-all ${
              isRecording 
                ? 'animate-pulse bg-error text-on-error' 
                : 'bg-secondary-container text-on-secondary-container hover:bg-secondary active:scale-95'
            }`}
          >
            <span className="material-symbols-outlined text-4xl">
              {isRecording ? 'stop' : 'mic'}
            </span>
          </button>

          <div className="select-none">
            <p className="font-sans text-lg font-bold text-on-surface">
              {isRecording ? `Gravando... Escutando seu ditado (${formatSecs(recSeconds)})` : 'Toque para ditar um novo saber ancestral'}
            </p>
            <p className="font-sans text-sm text-on-surface-variant max-w-sm mt-1 mx-auto">
              Sua fala será automaticamente capturada e convertida em texto para compor uma nova sabedoria de Dona Maria, Clarice ou novos anciãos.
            </p>
          </div>

          {isRecording && recTranscript && (
            <div className="bg-surface-container/60 p-4 rounded-xl border border-outline-variant text-[16px] italic font-sans max-w-sm">
              "{recTranscript}"
            </div>
          )}
        </div>
      </section>

      {/* Pop up form wrapper that appears when ditado completes */}
      {showAddForm && (
        <form onSubmit={handleSaveSaber} className="bg-surface-container border-2 border-primary rounded-2xl p-6 space-y-4 animate-fade-in">
          <div className="flex justify-between items-center bg-primary/10 p-3 rounded-xl select-none">
            <span className="font-sans text-sm font-bold text-primary">REVISAR DITADO ASSISTIDO</span>
            <button 
              type="button" 
              onClick={() => setShowAddForm(false)}
              className="text-primary hover:text-error text-sm font-bold"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-primary uppercase tracking-wider">Título do Saber</label>
              <input 
                type="text" 
                required
                value={formData.title}
                onChange={(e) => setFormData(plat => ({ ...formData, title: e.target.value }))}
                placeholder="Ex: O Chá de Capim-Santo do Vento"
                className="w-full bg-surface-bright border border-outline-variant rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary font-sans text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-primary uppercase tracking-wider">Nome do Elder (Ancião)</label>
              <input 
                type="text" 
                required
                value={formData.elderName}
                onChange={(e) => setFormData(plat => ({ ...formData, elderName: e.target.value }))}
                placeholder="Ex: Vó Josefa das Dores"
                className="w-full bg-surface-bright border border-outline-variant rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary font-sans text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-primary uppercase tracking-wider">Categoria</label>
              <select 
                value={formData.category}
                onChange={(e) => setFormData(plat => ({ ...formData, category: e.target.value as any }))}
                className="w-full bg-surface-bright border border-outline-variant rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary font-sans text-sm"
              >
                <option value="Saúde">Saúde (Ervas, Corpos)</option>
                <option value="Família">Família (Origens, Linhagem)</option>
                <option value="Histórias">Histórias (Tradição, Lendas)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-primary uppercase tracking-wider">Estado do Ancião</label>
              <select 
                value={formData.status}
                onChange={(e) => setFormData(plat => ({ ...formData, status: e.target.value as any }))}
                className="w-full bg-surface-bright border border-outline-variant rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary font-sans text-sm"
              >
                <option value="Viva">Viva</option>
                <option value="Falecido">Falecida / Falecido (Lembrança)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-primary uppercase tracking-wider">Localização de Origem</label>
              <input 
                type="text" 
                value={formData.location}
                onChange={(e) => setFormData(plat => ({ ...formData, location: e.target.value }))}
                placeholder="Ex: Chapada Diamantina, BA"
                className="w-full bg-surface-bright border border-outline-variant rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary font-sans text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-primary uppercase tracking-wider">Tags chave de busca (Separe por vírgula)</label>
              <input 
                type="text" 
                value={formData.tagsStr}
                onChange={(e) => setFormData(plat => ({ ...formData, tagsStr: e.target.value }))}
                placeholder="chá, gripe, inverno"
                className="w-full bg-surface-bright border border-outline-variant rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary font-sans text-sm"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-primary uppercase tracking-wider font-sans">Transcrição do Saber</label>
            <textarea 
              required
              rows={4}
              value={formData.content}
              onChange={(e) => setFormData(plat => ({ ...formData, content: e.target.value }))}
              placeholder="Digite ou edite a transcrição de áudio ditada..."
              className="w-full bg-surface-bright border border-outline-variant rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary font-sans text-sm"
            ></textarea>
          </div>

          {/* Toggle restriction flag */}
          <div className="flex items-center gap-2 select-none border border-outline-variant rounded-xl p-3 bg-surface-bright max-w-md">
            <input 
              type="checkbox"
              id="restricted-toggle-checkbox"
              checked={formData.restricted}
              onChange={(e) => setFormData(plat => ({ ...formData, restricted: e.target.checked }))}
              className="w-5 h-5 rounded text-primary focus:ring-primary border-outline"
            />
            <label htmlFor="restricted-toggle-checkbox" className="text-xs font-bold text-[#1b1d0e] leading-snug">
              Este saber circula apenas entre membros protegidos deste círculo.
            </label>
          </div>

          <div className="pt-2">
            <button 
              type="submit"
              className="w-full h-[52px] bg-secondary text-white rounded-xl font-sans text-sm font-bold shadow-md hover:bg-secondary/95 active:translate-y-0.5 duration-100 flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined">diversity_3</span>
              <span>Guardar Saber no Círculo e Publicar na Trilha</span>
            </button>
          </div>
        </form>
      )}

      {/* Bento Grid: Curation inbox and Mourning toggle (Luto) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Inbox / Recolhimento Section */}
        <section className="bg-surface-container rounded-2xl border-2 border-outline-variant p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-primary">inventory_2</span>
                <h3 className="font-sans text-[20px] font-bold text-primary">Curation - Recolhimento</h3>
              </div>
              <span className="bg-primary-container text-on-primary-container px-3 py-1 rounded-full text-xs font-bold font-sans">
                {pendingSaberes.length} pendentes
              </span>
            </div>

            {/* List inbox pending cards */}
            <div className="space-y-3">
              {pendingSaberes.map(s => (
                <div 
                  key={s.id} 
                  onClick={() => { triggerHaptic(10); setReviewSaber(s); }}
                  className="bg-surface-bright p-4 rounded-xl border border-outline-variant flex gap-4 items-center cursor-pointer hover:bg-surface-container-high hover:border-primary transition-all duration-150"
                >
                  <div className="w-12 h-12 rounded-full overflow-hidden flex-shrink-0 border border-outline-variant/30">
                    <img src={s.elderPortrait} alt={s.elderName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <div className="flex-grow min-w-0">
                    <p className="font-bold text-sm truncate">{s.title}</p>
                    <p className="text-xs text-on-surface-variant font-medium">Marcado por: "{s.reviewReason}"</p>
                  </div>
                  <span className="material-symbols-outlined text-outline">chevron_right</span>
                </div>
              ))}

              {pendingSaberes.length === 0 && (
                <p className="text-center font-sans text-sm italic text-on-surface-variant py-8">
                  Sem saberes pendentes para revisão no momento! Todos os saberes do círculo gozam de plena harmonia.
                </p>
              )}
            </div>
          </div>

          <button 
            type="button"
            onClick={() => {
              if (pendingSaberes.length > 0) {
                setReviewSaber(pendingSaberes[0]);
              } else {
                alert("Nenhum relato pendente no momento!");
              }
            }}
            className="mt-6 w-full py-4 bg-surface-container-highest text-primary font-sans font-bold rounded-xl hover:bg-primary-fixed-dim transition-colors border border-outline-variant/50 active:scale-95 duration-100"
          >
            Ver todos saberes da guarda
          </button>
        </section>

        {/* Mourning (Luto) activation ritual section */}
        <section className="bg-inverse-surface text-inverse-on-surface rounded-2xl p-6 flex flex-col justify-between overflow-hidden relative border-2 border-inverse-surface">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4 select-none">
              <span className="material-symbols-outlined text-secondary-fixed">dark_mode</span>
              <h3 className="font-sans text-[20px] font-bold text-secondary-fixed">Ritual de Despedida</h3>
            </div>
            <p className="font-sans text-sm text-[16px] leading-[22px] opacity-90 mb-6">
              Honre a despedida ou partida de um ente querido do círculo popular. Ao iniciar o Ritual, as cores da interface se recolhem em luto, evocando o sobriedade em preto e branco tradicional por 7 dias.
            </p>
          </div>

          <button 
            type="button"
            onClick={handleRitualToggle}
            id="mourning-toggle-btn"
            className="relative z-10 w-full py-5 bg-secondary-container text-on-secondary-container font-sans text-sm font-bold rounded-xl shadow-lg active:translate-y-1 transition-all flex items-center justify-center gap-3 hover:bg-secondary-fixed"
          >
            <span className="material-symbols-outlined">flare</span>
            <span>{isMourning ? 'Concluir Luto (Restabelecer Cores)' : 'Iniciar Ritual de Luto'}</span>
          </button>

          {/* Dotted dark theme traditional background decoration styling */}
          <div className="absolute inset-0 opacity-[0.04] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '16px 16px' }}></div>
        </section>
      </div>

      {/* Safe Space Curation Philosophy Quote */}
      <div className="py-8 text-center px-4 border-t border-outline-variant mt-8 select-none">
        <p className="font-sans text-sm text-on-surface-variant italic">
          "A memória não é apenas o que lembramos que passou, mas sim aquilo em que concordamos em cuidar carinhosamente juntos."
        </p>
      </div>

      {/* Review Dialog modal drawer for pending curation items */}
      {reviewSaber && (
        <div id="review-modal-backing" className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-surface rounded-3xl border-2 border-outline-variant p-6 max-w-md w-full space-y-4">
            <div className="flex items-center gap-3 border-b-2 border-outline-variant pb-3 justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary">assignment_late</span>
                <span className="font-sans text-sm font-black text-secondary">REVISAR MEMÓRIA DA GUARDA</span>
              </div>
              <button onClick={() => setReviewSaber(null)} className="material-symbols-outlined text-outline hover:text-error text-xl">close</button>
            </div>

            <div className="flex gap-4">
              <img src={reviewSaber.elderPortrait} alt="elder portrait" className="w-14 h-14 rounded-full border border-outline object-cover" referrerPolicy="no-referrer" />
              <div>
                <h4 className="font-sans text-md font-bold text-primary">{reviewSaber.elderName}</h4>
                <p className="text-xs text-error font-mono">Impedimento: {reviewSaber.reviewReason}</p>
                <p className="text-xs text-on-surface-variant">{reviewSaber.location}</p>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-primary font-bold block">Relato Capturado Originalmente:</span>
              <p className="text-sm italic bg-surface-container-low p-4 rounded-xl border border-outline-variant leading-relaxed text-on-surface-variant font-sans">
                "{reviewSaber.content}"
              </p>
            </div>

            {/* Quick corrective values */}
            <div className="space-y-2">
              <label htmlFor="modal-edit-text-review" className="text-xs text-primary font-bold block">Corrigir Detalhes / Transcrição:</label>
              <textarea 
                id="modal-edit-text-review"
                value={reviewSaber.content}
                onChange={(e) => setReviewSaber(plat => ({ ...reviewSaber, content: e.target.value } as any))}
                rows={3}
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-primary font-sans text-xs"
              ></textarea>
            </div>

            {/* Quick Actions approvals or deletes */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button 
                type="button"
                onClick={() => {
                  onDeleteSaber(reviewSaber.id);
                  setReviewSaber(null);
                  triggerHaptic([100, 50, 100]);
                }}
                className="py-3 bg-error-container text-on-error-container font-sans text-xs font-bold rounded-xl border border-error/20 hover:bg-error/10 active:scale-95 duration-100"
              >
                Excluir Relato
              </button>

              <button 
                type="button"
                onClick={() => {
                  onApproveSaber(reviewSaber.id);
                  setReviewSaber(null);
                  triggerHaptic(50);
                }}
                className="py-3 bg-secondary-container text-on-secondary-container font-sans text-xs font-bold rounded-xl hover:bg-secondary-fixed active:scale-95 duration-100"
              >
                Aprovar & Publicar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
