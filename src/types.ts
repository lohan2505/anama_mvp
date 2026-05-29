export interface Saber {
  id: string;
  title: string;
  elderName: string;
  elderPortrait: string;
  category: 'Família' | 'Saúde' | 'Histórias';
  content: string;
  status: 'Viva' | 'Falecido';
  location: string;
  tags: string[];
  approved: boolean;
  needsReview: boolean;
  reviewReason?: string;
  duration: string; // e.g., "04:30"
  audioText: string;
  hearingVotes: number;
  successVotes: number;
  failVotes: number;
  protectedVotes: number;
  restricted: boolean;
}

export interface Testimonial {
  id: string;
  saberId: string;
  speakerName: string;
  text: string;
  timestamp: string;
  isAudio: boolean;
  audioDuration?: string;
}

export type ActiveTab = 'inicio' | 'trilha' | 'gravar' | 'perfil';

export interface AppState {
  isMourning: boolean;
  activeSaberId: string | null;
  isPlaying: boolean;
  activeTab: ActiveTab;
  onboardingCompleted: boolean;
  filterCategory: 'todos' | 'Família' | 'Saúde' | 'Histórias';
  viewingSaberId: string | null;
  role: 'member' | 'guardian';
  userAvatar?: string;
  userName?: string;
}
