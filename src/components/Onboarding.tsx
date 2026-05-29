import React, { useState, useEffect, useRef } from 'react';

interface OnboardingProps {
  onComplete: (userName: string, signatureAudioBlob: Blob | null, signatureTranscript: string) => void;
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [userName, setUserName] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [statusText, setStatusText] = useState('Toque para iniciar o compromisso');
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize browser speech recognition if available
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
          setTranscript(prev => (prev + ' ' + currentTranscript).trim());
        }
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition error: ", e);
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

  const startRecording = async () => {
    triggerHaptic([100, 50, 100]);
    setIsRecording(true);
    setTranscript('');
    setSeconds(0);
    setStatusText('Gravando compromisso...');
    audioChunksRef.current = [];

    // Attempt to access actual microphone
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        
        // Let's create a beautiful default transcript if nothing was said or speech recognition não funcionou
        let finalTranscript = transcript.trim();
        if (!finalTranscript) {
          finalTranscript = "Que os saberes de nossos avós continuem a nutrir nossa terra e nossos filhos. Eu assumo esse compromisso.";
        }
        
        setStatusText('Compromisso gravado com respeito!');
        triggerHaptic(50);
        
        setTimeout(() => {
          onComplete(
            userName.trim() || 'Guardião Anônimo',
            audioBlob,
            finalTranscript
          );
        }, 1500);

        // Stop all track media streams to release the microphone light
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      
      // Start browser standard SpeechRecognition if exists
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          console.error(e);
        }
      }

      // Interval clock
      timerRef.current = window.setInterval(() => {
        setSeconds(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.warn("Could not start real microphone, simulating recording placeholder:", err);
      // Fallback fake recording
      timerRef.current = window.setInterval(() => {
        setSeconds(prev => prev + 1);
      }, 1000);
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // Ignored
      }
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      // Simulate finish in case real recording was blocked/unsupported
      triggerHaptic(50);
      setStatusText('Compromisso guardado com respeito!');
      const fakeTranscript = transcript.trim() || "Que os saberes de nossos avós continuem a nutrir nossa terra. Eu assumo esse compromisso.";
      setTimeout(() => {
        onComplete(userName.trim() || 'Guardião Anônimo', null, fakeTranscript);
      }, 1500);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div id="onboarding-root" className="min-h-screen bg-background text-on-surface flex flex-col justify-between relative px-margin-mobile py-8 overflow-hidden">
      {/* Texture overlay for physical warmth */}
      <div className="absolute inset-0 bg-grain z-0"></div>

      {/* Brand Header */}
      <header className="z-10 text-center mt-6">
        <h1 className="font-sans font-extrabold text-[40px] leading-[52px] text-primary tracking-tighter">Anama</h1>
        <p className="text-secondary text-sm font-bold uppercase tracking-widest mt-1">Círculo de Tradição Oral</p>
      </header>

      {/* Main Form Section */}
      <main className="z-10 flex-1 flex flex-col items-center justify-center max-w-lg mx-auto w-full my-8">
        <div className="w-full space-y-6">
          {/* Welcome Title */}
          <div className="text-center space-y-2">
            <h2 className="font-sans text-[28px] leading-[36px] font-bold text-on-surface">
              Sua Assinatura Cultural
            </h2>
            <p className="font-sans text-body-lg text-on-surface-variant px-4">
              Grave um conselho que você recebeu e que guardou com carinho no peito.
            </p>
          </div>

          {/* User Name Input (Prepares identity for the user feedback inside detail screen) */}
          <div className="bg-surface-container-low p-4 rounded-2xl border-2 border-outline-variant space-y-2">
            <label className="block text-left text-sm font-bold text-primary uppercase tracking-wider">
              Como a comunidade lhe chama?
            </label>
            <input
              type="text"
              id="name-input"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Digite seu nome (ex: Neto de Rosa, Maria do Rosário)"
              className="w-full bg-surface-container-lowest border-2 border-outline-variant rounded-xl p-3 focus:outline-none focus:ring-4 focus:ring-primary-fixed focus:border-primary transition-all text-on-surface font-sans"
            />
          </div>

          {/* Giant Microphone Button */}
          <div className="relative flex flex-col items-center justify-center my-8">
            {/* Visual Pulsing Rings standard visual effects */}
            {isRecording && (
              <>
                <div className="absolute w-[200px] h-[200px] rounded-full bg-secondary-container opacity-20 pulse-active"></div>
                <div className="absolute w-[240px] h-[240px] rounded-full border-4 border-secondary-fixed opacity-40 pulse-active" style={{ animationDelay: '1s' }}></div>
              </>
            )}

            {/* Microphone circle */}
            <button
              id="mic-onboarding-btn"
              onClick={toggleRecording}
              aria-label="Gravar compromisso"
              className={`relative z-20 w-[120px] h-[120px] rounded-full flex flex-col items-center justify-center transition-all duration-150 mic-shadow ${
                isRecording 
                  ? 'bg-error text-on-error hover:bg-error-container' 
                  : 'bg-secondary-container text-on-secondary-container hover:bg-secondary-fixed active:scale-95'
              }`}
            >
              <span className={`material-symbols-outlined !text-[56px] ${isRecording ? 'hidden' : 'block'}`} style={{ fontVariationSettings: "'FILL' 1" }}>mic</span>
              <span className={`material-symbols-outlined !text-[56px] ${isRecording ? 'block' : 'hidden'}`} style={{ fontVariationSettings: "'FILL' 1" }}>stop</span>
            </button>
          </div>

          {/* Realtime Audio Wave decoration when recording */}
          {isRecording && (
            <div className="flex justify-center items-end gap-1 h-6 transition-all duration-300">
              <div className="w-[4px] h-3 bg-secondary rounded-full audio-wave-bar" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-[4px] h-5 bg-secondary rounded-full audio-wave-bar" style={{ animationDelay: '0.3s' }}></div>
              <div className="w-[4px] h-4 bg-secondary rounded-full audio-wave-bar" style={{ animationDelay: '0.2s' }}></div>
              <div className="w-[4px] h-6 bg-secondary rounded-full audio-wave-bar" style={{ animationDelay: '0.5s' }}></div>
              <div className="w-[4px] h-2 bg-secondary rounded-full audio-wave-bar" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-[4px] h-4 bg-secondary rounded-full audio-wave-bar" style={{ animationDelay: '0.4s' }}></div>
            </div>
          )}

          {/* Transcript / Subtitle display */}
          <div className="text-center max-w-xs mx-auto space-y-4">
            <div className="flex flex-col gap-1">
              <span id="onboarding-status" className={`text-sm font-bold uppercase tracking-widest ${isRecording ? 'text-error animate-pulse' : 'text-primary'}`}>
                {isRecording ? `GRAVANDO (${formatTime(seconds)})` : statusText}
              </span>
              
              {isRecording && transcript && (
                <p className="text-sm italic text-on-surface bg-surface-container/80 p-2 rounded-lg border border-outline-variant max-h-16 overflow-y-auto">
                  "{transcript}"
                </p>
              )}
            </div>

            <p className="font-sans text-sm text-on-surface-variant leading-relaxed italic">
              "Este áudio é o seu compromisso de respeito com o círculo de saberes. Ele permanecerá privado."
            </p>
          </div>
        </div>
      </main>

      {/* Onboarding Steps Visual Indicator */}
      <footer className="z-10 w-full flex justify-center gap-2 mt-auto">
        <div className="w-3 h-3 rounded-full bg-primary"></div>
        <div className="w-3 h-3 rounded-full bg-outline-variant"></div>
        <div className="w-3 h-3 rounded-full bg-outline-variant"></div>
      </footer>

      {/* Decorative Traditional Indigenous Pattern */}
      <div className="absolute bottom-0 left-0 right-0 h-32 opacity-5 pointer-events-none z-0 overflow-hidden select-none">
        <img 
          className="w-full h-full object-cover grayscale mix-blend-multiply" 
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuCKItaApEPcDc6PI4LfbNMA9hX_R5sDpIOqGEzv7JLvaCBDaYByThxrU5i0hrXdUn2SDE-pa4JMtE34EIR96V7aZZqkYxub8Xg-xA6Tl3YgeIQT5dWe5XcPp3nQMObzEQtv9KvoM17TVURhDB2L27o1K1Y6QdvDgetOP5vpW_5Y9tbvSUMHlKa_O8VrWBAfYuuIeuA14SpMjPGBibSKUKEyngpWw9gXSZRzfeQZRqL1I00naq2EoV7JbdeolbHRsv7z2ejirPXHsTs" 
          alt="Padrao Indigena" 
          referrerPolicy="no-referrer"
        />
      </div>
    </div>
  );
}
