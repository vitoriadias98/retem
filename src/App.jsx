import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Upload,
  BookOpen,
  Layers,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Download,
  Trash2,
  Plus,
  RotateCcw,
  Sparkles,
  FileText,
  ChevronRight,
  Brain,
  Clock,
  Target,
  Filter,
  Search,
  Edit3,
  Save,
  Smartphone,
  Share,
  Check,
  ArrowRight,
  X,
  Cloud,
  CloudOff,
  Loader2
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';

// ==========================================
// CLOUD SYNC INITIALIZATION
// ==========================================
const appId = typeof __app_id !== 'undefined' ? __app_id : 'retem-33c90';
let firebaseApp = null;
let db = null;
let auth = null;

try {
  const firebaseConfig =
    typeof __firebase_config !== 'undefined'
      ? JSON.parse(__firebase_config)
      : {
          apiKey: "AIzaSyBLTnkmoLO-04-fR89OaNN-RoHRWAww_Rc",
          authDomain: "retem-33c90.firebaseapp.com",
          projectId: "retem-33c90",
          storageBucket: "retem-33c90.firebasestorage.app",
          messagingSenderId: "131829801183",
          appId: "1:131829801183:web:8bea777339600dd6c5496a",
        };
  firebaseApp = initializeApp(firebaseConfig);
  db = getFirestore(firebaseApp);
  auth = getAuth(firebaseApp);
} catch (err) {
  console.error('Erro ao inicializar sincronização na nuvem:', err);
}

// ==========================================
// CONSTANTS & SAMPLE DATA (Clinical/Medical)
// ==========================================

const STORAGE_KEY = 'retem_data_v1';

const ERROR_REASONS = [
  { id: 'Lacuna teórica', label: 'Lacuna teórica', color: 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]' },
  { id: 'Distrator/Pegadinha', label: 'Distrator / Pegadinha', color: 'bg-[#FFEDD5] text-[#9A3412] border-[#FED7AA]' },
  { id: 'Distração', label: 'Distração', color: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]' },
  { id: 'Cálculo/Dose', label: 'Cálculo / Dose', color: 'bg-[#FCE7F3] text-[#9D174D] border-[#FBCFE8]' },
];

const INITIAL_SAMPLE_DATA = {
  exams: [
    {
      id: 'exam-sample-1',
      title: 'Simulado Residência Pediatria & Clínica 2026',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      totalQuestions: 5,
      correctCount: 2,
    },
  ],
  questions: [
    {
      id: 'q-1',
      examId: 'exam-sample-1',
      number: 1,
      topic: 'Pediatria — Infectologia',
      subtopic: 'Doença de Kawasaki',
      stem: 'Lactente de 18 meses apresenta febre alta há 6 dias, associada a hiperemia conjuntival bilateral não purulenta, língua em framboesa, edema endurecido de mãos e pés e exantema polimorfo. Qual é a conduta prioritária para prevenir a principal complicação grave?',
      options: {
        A: 'Iniciar penicilina benzatina IM em dose única.',
        B: 'Iniciar imunoglobulina endovenosa (IVIG) 2 g/kg + AAS em dose anti-inflamatória.',
        C: 'Prescrever corticoterapia oral isolada por 14 dias.',
        D: 'Aguardar sorologia viral antes de iniciar qualquer terapia.',
      },
      correctOption: 'B',
      selectedOption: 'A',
      isCorrect: false,
      errorReason: 'Distrator/Pegadinha',
      goldenRule: 'Febre ≥ 5 dias + 4 de 5 critérios (conjuntivite não purulenta, mucosa oral, exantema, extremidades, linfonodomegalia cervical) = Doença de Kawasaki. Tratar antes do 10º dia com IVIG + AAS para prevenir aneurisma de coronárias.',
      explanation: 'A língua em framboesa e exantema confundem com escarlatina (que responderia a penicilina). Porém, febre prolongada ≥ 5 dias com conjuntivite não purulenta e edema de extremidades fecham Kawasaki.',
      status: 'revisar', // 'revisar' | 'dominado'
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'q-2',
      examId: 'exam-sample-1',
      number: 2,
      topic: 'Pediatria — Reanimação',
      subtopic: 'Bronquiolite Viral Aguda',
      stem: 'Lactente de 4 meses chega ao PS com coriza há 3 dias, evoluindo com taquipneia leve (FR 54 irpm), sibilos difusos e SatO2 94% em ar ambiente. Aceita seio materno adequadamente. Qual a conduta mais adequada?',
      options: {
        A: 'Nebulização com salbutamol de 20/20 min por 1 hora.',
        B: 'Corticoide sistêmico (prednisolona) + azitromicina.',
        C: 'Medidas de suporte: aspiração nasal suave, hidratação e observação.',
        D: 'Oxigenoterapia em máscara não reinalante imediatamente.',
      },
      correctOption: 'C',
      selectedOption: 'A',
      isCorrect: false,
      errorReason: 'Lacuna teórica',
      goldenRule: 'Bronquiolite viral aguda típica: NÃO usar rotina de broncodilatador, corticoide ou antibiótico. O2 apenas se SatO2 < 90–92%. Conduta padrão é suporte (lavagem/aspiração nasal e hidratação).',
      explanation: 'O reflexo de prescrever salbutamol para todo sibilo é a pegadinha clássica em lactentes jovens com primeiro episódio de sibilância (bronquiolite).',
      status: 'revisar',
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'q-3',
      examId: 'exam-sample-1',
      number: 3,
      topic: 'Clínica Médica — Farmacologia',
      subtopic: 'Dose Pediátrica / Amoxicilina',
      stem: 'Criança de 15 kg com diagnóstico de otite média aguda (OMA) sem fatores de risco recebe prescrição de amoxicilina 50 mg/kg/dia dividida de 8/8h (apresentação 250 mg/5 mL). Quantos mL devem ser administrados em cada tomada?',
      options: {
        A: '2,5 mL por tomada',
        B: '5 mL por tomada',
        C: '7,5 mL por tomada',
        D: '10 mL por tomada',
      },
      correctOption: 'B',
      selectedOption: 'D',
      isCorrect: false,
      errorReason: 'Cálculo/Dose',
      goldenRule: 'Dose diária total = 15 kg × 50 mg = 750 mg/dia. Dividida em 3 tomadas (8/8h) = 250 mg por tomada. Como a suspensão tem 250 mg em 5 mL, cada tomada é exatamente 5 mL.',
      explanation: 'Erro clássico de esquecer de dividir a dose diária total pelo número de tomadas (8/8h = 3x/dia).',
      status: 'revisar',
      createdAt: new Date(Date.now() - 86400000 * 1).toISOString(),
    },
  ],
  flashcards: [
    {
      id: 'fc-1',
      questionId: 'q-1',
      topic: 'Pediatria — Infectologia',
      front: 'Lactente com febre ≥ 5 dias + língua em framboesa + conjuntivite NÃO purulenta + edema de mãos/pés.\n\nPor que NÃO tratar apenas como escarlatina?',
      back: 'Porque é Doença de Kawasaki!\n\nConduta prioritária (< 10 dias): Imunoglobulina EV (2 g/kg) + AAS em dose anti-inflamatória.\nObjetivo: prevenir aneurisma de artérias coronárias.',
      ease: 2.5,
      interval: 0,
      reps: 0,
      dueAt: new Date().toISOString(),
      lastReviewedAt: null,
    },
    {
      id: 'fc-2',
      questionId: 'q-2',
      topic: 'Pediatria — Reanimação',
      front: 'Lactente de 4 meses com 1º episódio de sibilância (bronquiolite viral) e SatO2 94%.\n\nQual é o erro clássico de conduta no PS?',
      back: 'Erro clássico: prescrever salbutamol, corticoide ou antibiótico de rotina.\n\nRegra de ouro: apenas suporte (lavagem/aspiração nasal e hidratação). O2 só se SatO2 < 90–92%.',
      ease: 2.5,
      interval: 0,
      reps: 0,
      dueAt: new Date().toISOString(),
      lastReviewedAt: null,
    },
    {
      id: 'fc-3',
      questionId: 'q-3',
      topic: 'Clínica Médica — Farmacologia',
      front: 'Cálculo rápido: Criança 15 kg, Amoxicilina 50 mg/kg/dia de 8/8h (suspensão 250 mg/5 mL).\n\nQual o passo que evita dar o dobro ou triplo da dose?',
      back: 'Sempre dividir o total diário pelo nº de tomadas!\n\n1) Total/dia: 15 × 50 = 750 mg/dia\n2) 8/8h (÷ 3): 250 mg/tomada\n3) Volume: 5 mL por tomada.',
      ease: 2.5,
      interval: 0,
      reps: 0,
      dueAt: new Date().toISOString(),
      lastReviewedAt: null,
    },
  ],
};

// ==========================================
// SM-2 SPACED REPETITION HELPER
// ==========================================

function calculateSM2(card, quality) {
  // quality: 1 = Errei (Again), 2 = Difícil (Hard), 3 = Bom (Good), 4 = Fácil (Easy)
  let { ease = 2.5, interval = 0, reps = 0 } = card;

  if (quality === 1) {
    reps = 0;
    interval = 1; // review tomorrow (or same session)
    ease = Math.max(1.3, ease - 0.2);
  } else if (quality === 2) {
    reps = reps + 1;
    interval = interval === 0 ? 1 : Math.max(1, Math.round(interval * 1.2));
    ease = Math.max(1.3, ease - 0.15);
  } else if (quality === 3) {
    reps = reps + 1;
    if (interval === 0) interval = 1;
    else if (interval === 1) interval = 3;
    else interval = Math.round(interval * ease);
  } else if (quality === 4) {
    reps = reps + 1;
    if (interval === 0) interval = 4;
    else interval = Math.round(interval * ease * 1.3);
    ease = ease + 0.15;
  }

  const nextDue = new Date();
  nextDue.setDate(nextDue.getDate() + interval);

  return {
    ...card,
    ease: Number(ease.toFixed(2)),
    interval,
    reps,
    dueAt: nextDue.toISOString(),
    lastReviewedAt: new Date().toISOString(),
  };
}

// ==========================================
// UTILITY HELPERS
// ==========================================

function formatRelativeDate(isoString) {
  if (!isoString) return 'Hoje';
  const target = new Date(isoString);
  const now = new Date();
  const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Hoje';
  if (diffDays === 1) return 'Amanhã';
  return `Em ${diffDays} dias`;
}

function getReasonStyle(reasonId) {
  const found = ERROR_REASONS.find((r) => r.id === reasonId);
  return found ? found.color : 'bg-stone-100 text-stone-700 border-stone-200';
}

// ==========================================
// IOS PWA / SAFARI SETUP HELPER
// ==========================================

function setupIOSPWA() {
  if (typeof document === 'undefined') return () => {};

  const createdNodes = [];
  const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect width="180" height="180" rx="40" fill="#D8E8DC"/><path d="M90 42c-24 0-42 17-42 39 0 12 5 22 13 29v24c0 4 3 7 7 7h44c4 0 7-3 7-7v-24c8-7 13-17 13-29 0-22-18-39-42-39zm-12 46a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm24 0a7 7 0 1 1 0-14 7 7 0 0 1 0 14z" fill="#2C5234"/></svg>`;
  const iconDataUri = `data:image/svg+xml,${encodeURIComponent(iconSvg)}`;

  const ensureMeta = (name, content, isProperty = false) => {
    const selector = isProperty ? `meta[property="${name}"]` : `meta[name="${name}"]`;
    let meta = document.head.querySelector(selector);
    if (!meta) {
      meta = document.createElement('meta');
      if (isProperty) meta.setAttribute('property', name);
      else meta.setAttribute('name', name);
      document.head.appendChild(meta);
      createdNodes.push(meta);
    }
    meta.setAttribute('content', content);
  };

  const ensureLink = (rel, href, extra = {}) => {
    let link = document.head.querySelector(`link[rel="${rel}"]`);
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', rel);
      document.head.appendChild(link);
      createdNodes.push(link);
    }
    link.setAttribute('href', href);
    Object.entries(extra).forEach(([k, v]) => link.setAttribute(k, v));
  };

  document.title = 'Retém — Caderno de Erros & Flashcards';
  ensureMeta('apple-mobile-web-app-capable', 'yes');
  ensureMeta('apple-mobile-web-app-status-bar-style', 'default');
  ensureMeta('apple-mobile-web-app-title', 'Retém');
  ensureMeta('theme-color', '#FAF8F5');
  ensureMeta('viewport', 'width=device-width, initial-scale=1.0, viewport-fit=cover');

  ensureLink('apple-touch-icon', iconDataUri, { sizes: '180x180' });

  const manifest = {
    name: 'Retém — Caderno de Erros & Flashcards',
    short_name: 'Retém',
    description: 'Caderno de erros e flashcards com repetição espaçada (SM-2) a partir de provas em PDF.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF8F5',
    theme_color: '#FAF8F5',
    icons: [
      {
        src: iconDataUri,
        sizes: '180x180',
        type: 'image/svg+xml',
        purpose: 'any maskable',
      },
    ],
  };

  const blob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
  const manifestUrl = URL.createObjectURL(blob);
  ensureLink('manifest', manifestUrl);

  return () => {
    URL.revokeObjectURL(manifestUrl);
    createdNodes.forEach((node) => node.remove());
  };
}

function detectIOSStandalone() {
  if (typeof window === 'undefined') return { isIOS: false, isStandalone: false };
  const ua = window.navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean(window.navigator.standalone);
  return { isIOS, isStandalone };
}

// ==========================================
// MAIN APP COMPONENT
// ==========================================

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | import | notebook | flashcards
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [iosInfo, setIosInfo] = useState({ isIOS: false, isStandalone: false });
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'offline'
  const [syncError, setSyncError] = useState('');
  const isRemoteUpdate = useRef(false);

  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('erroflow_data_v1');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error('Erro ao carregar localStorage:', e);
    }
    return INITIAL_SAMPLE_DATA;
  });

  // Authenticate user for cloud sync
  useEffect(() => {
    if (!auth) {
      setSyncStatus('offline');
      setSyncError('Firebase não inicializou.');
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
        setSyncError('');
      } catch (err) {
        console.error('Erro na autenticação de sincronização:', err);
        setSyncError(err?.code || err?.message || 'Erro de autenticação');
        setSyncStatus('offline');
      }
    };

    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setSyncStatus('syncing');
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen for real-time updates from the cloud
  useEffect(() => {
    if (!db || !user) return;

    const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'retem_store', 'main');

    const unsubscribe = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const remoteData = snap.data();
          if (remoteData && remoteData.payload) {
            try {
              const parsed = JSON.parse(remoteData.payload);
              isRemoteUpdate.current = true;
              setData(parsed);
            } catch (e) {
              console.error('Erro ao ler dados sincronizados:', e);
            }
          }
        }
        setSyncStatus('synced');
      },
      (err) => {
        console.error('Erro no listener de sincronização:', err);
        setSyncError(err?.code || err?.message || 'Erro ao ler nuvem');
        setSyncStatus('offline');
      }
    );

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    const cleanup = setupIOSPWA();
    setIosInfo(detectIOSStandalone());
    return cleanup;
  }, []);

  // Persist to localStorage & Cloud Sync
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('Erro ao salvar localStorage:', e);
    }

    if (isRemoteUpdate.current) {
      isRemoteUpdate.current = false;
      return;
    }

    if (!db || !user) return;

    const saveToCloud = async () => {
      setSyncStatus('syncing');
      try {
        const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'retem_store', 'main');
        await setDoc(docRef, {
          payload: JSON.stringify(data),
          updatedAt: new Date().toISOString(),
        });
        setSyncStatus('synced');
      } catch (err) {
        console.error('Erro ao sincronizar na nuvem:', err);
        setSyncError(err?.code || err?.message || 'Erro ao salvar');
        setSyncStatus('offline');
      }
    };

    const timer = setTimeout(saveToCloud, 600);
    return () => clearTimeout(timer);
  }, [data, user]);

  // Derived metrics
  const stats = useMemo(() => {
    const wrongQuestions = data.questions.filter((q) => !q.isCorrect);
    const totalExamsQuestions = data.exams.reduce((acc, ex) => acc + (ex.totalQuestions || 0), 0);
    const totalCorrect = data.exams.reduce((acc, ex) => acc + (ex.correctCount || 0), 0);
    const effectiveTotal = Math.max(totalExamsQuestions, data.questions.length);
    const accuracy = effectiveTotal > 0 ? Math.round((totalCorrect / effectiveTotal) * 100) : 0;

    const now = new Date();
    const dueCards = data.flashcards.filter((fc) => new Date(fc.dueAt) <= now);

    const byTopic = {};
    wrongQuestions.forEach((q) => {
      const t = q.topic || 'Geral';
      byTopic[t] = (byTopic[t] || 0) + 1;
    });

    const sortedTopics = Object.entries(byTopic).sort((a, b) => b[1] - a[1]);

    return {
      totalWrong: wrongQuestions.length,
      reviewedCount: wrongQuestions.filter((q) => q.status === 'dominado').length,
      accuracy,
      dueCount: dueCards.length,
      totalCards: data.flashcards.length,
      sortedTopics,
    };
  }, [data]);

  const handleResetDemo = () => {
    setData(INITIAL_SAMPLE_DATA);
  };

  const handleClearAll = () => {
    setData({ exams: [], questions: [], flashcards: [] });
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retem-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportAnkiCSV = () => {
    const header = 'Frente,Verso,Assunto\n';
    const rows = data.flashcards
      .map((fc) => {
        const clean = (s) => `"${String(s || '').replace(/"/g, '""').replace(/\n/g, '<br>')}"`;
        return `${clean(fc.front)},${clean(fc.back)},${clean(fc.topic)}`;
      })
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retem-anki-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const dismissIOSModal = (remember = true) => {
    if (remember) {
      try {
        localStorage.setItem('retem_ios_prompt_dismissed', '1');
      } catch (e) {
        console.error(e);
      }
    }
    setShowIOSModal(false);
  };

  const navItems = [
    { id: 'dashboard', label: 'Progresso', icon: LayoutDashboard },
    { id: 'import', label: 'Importar PDF', icon: Upload },
    { id: 'notebook', label: 'Caderno de Erros', icon: BookOpen, badge: stats.totalWrong },
    { id: 'flashcards', label: 'Flashcards', icon: Layers, badge: stats.dueCount },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#292524] flex flex-col md:flex-row font-sans antialiased">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 bg-white border-r border-[#EAE5DC] p-5 sticky top-0 h-screen justify-between">
        <div>
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8 px-1">
            <div className="w-10 h-10 rounded-2xl bg-[#D8E8DC] flex items-center justify-center text-[#2C5234] shadow-sm">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight text-[#1C1917] leading-tight">Retém</h1>
              <p className="text-xs text-[#78716C]">Caderno de Erros & Flashcards</p>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-[#EEF4EF] text-[#23472B] shadow-sm'
                      : 'text-[#57534E] hover:bg-[#F5F2EC] hover:text-[#1C1917]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                        item.id === 'flashcards'
                          ? 'bg-[#FFEDD5] text-[#9A3412]'
                          : 'bg-[#EDE9FE] text-[#5B21B6]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Export & Status */}
        <div className="space-y-3 pt-4 border-t border-[#EAE5DC]">
          <div className="bg-[#F7F4EF] rounded-xl p-3 text-xs text-[#57534E]">
            <div className="flex items-center justify-between mb-1">
              <p className="font-semibold text-[#292524]">Sincronização</p>
              {syncStatus === 'syncing' && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#075985]">
                  <Loader2 className="w-3 h-3 animate-spin" /> Salvando...
                </span>
              )}
              {syncStatus === 'synced' && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#2C5234]">
                  <Cloud className="w-3 h-3" /> Na nuvem
                </span>
              )}
              {syncStatus === 'offline' && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#78716C]">
                  <CloudOff className="w-3 h-3" /> Local
                </span>
              )}
            </div>
            <p>
              {syncStatus === 'synced'
                ? 'Seus erros e flashcards ficam sincronizados entre dispositivos.'
                : 'Seus dados estão salvos neste navegador. Exporte para backup.'}
            </p>
            {syncError && (
              <p className="mt-1.5 text-[10px] text-[#991B1B] font-mono break-all bg-[#FEE2E2] px-2 py-1 rounded-lg">
                Detalhe: {syncError}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={exportAnkiCSV}
              className="flex items-center justify-center gap-1.5 text-xs font-medium bg-white border border-[#E5DFD5] hover:bg-[#F5F2EC] text-[#44403C] py-2 px-2 rounded-lg transition"
            >
              <Download className="w-3.5 h-3.5" />
              Anki CSV
            </button>
            <button
              onClick={exportJSON}
              className="flex items-center justify-center gap-1.5 text-xs font-medium bg-white border border-[#E5DFD5] hover:bg-[#F5F2EC] text-[#44403C] py-2 px-2 rounded-lg transition"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </button>
          </div>
          <button
            onClick={() => setShowIOSModal(true)}
            className="w-full flex items-center justify-center gap-1.5 text-xs font-medium bg-[#EEF4EF] hover:bg-[#DFECE1] text-[#23472B] py-2 px-3 rounded-lg transition"
          >
            <Smartphone className="w-3.5 h-3.5" />
            Instalar no iPhone
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header
        className="md:hidden bg-white/95 backdrop-blur border-b border-[#EAE5DC] px-4 pb-3 flex items-center justify-between sticky top-0 z-30"
        style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#D8E8DC] flex items-center justify-center text-[#2C5234]">
            <Brain className="w-4 h-4" />
          </div>
          <div className="leading-tight">
            <span className="font-bold text-base text-[#1C1917] block">Retém</span>
            <span className="text-[10px] text-[#78716C] block">Caderno de Erros & Flashcards</span>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {syncStatus === 'synced' && (
            <span className="p-1.5 rounded-lg bg-[#EEF4EF] text-[#2C5234]" title="Sincronizado na nuvem">
              <Cloud className="w-3.5 h-3.5" />
            </span>
          )}
          {syncStatus === 'syncing' && (
            <span className="p-1.5 rounded-lg bg-[#E0F2FE] text-[#075985]" title="Sincronizando...">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            </span>
          )}
          {!iosInfo.isStandalone && (
            <button
              onClick={() => setShowIOSModal(true)}
              className="text-xs font-medium bg-[#EEF4EF] text-[#23472B] px-2.5 py-1.5 rounded-lg flex items-center gap-1"
            >
              <Smartphone className="w-3.5 h-3.5" />
              iPhone
            </button>
          )}
          <button
            onClick={exportAnkiCSV}
            className="text-xs font-medium bg-[#F5F2EC] text-[#44403C] px-2.5 py-1.5 rounded-lg flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            Anki
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main
        className="flex-1 p-4 md:p-8 max-w-6xl mx-auto w-full"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 92px)' }}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            stats={stats}
            data={data}
            onNavigate={setActiveTab}
            onExportJSON={exportJSON}
            onExportCSV={exportAnkiCSV}
            onResetDemo={handleResetDemo}
            onClearAll={handleClearAll}
          />
        )}
        {activeTab === 'import' && (
          <ImportPDFView
            data={data}
            setData={setData}
            onGoToNotebook={() => setActiveTab('notebook')}
          />
        )}
        {activeTab === 'notebook' && (
          <ErrorNotebookView
            data={data}
            setData={setData}
            onGoToFlashcards={() => setActiveTab('flashcards')}
          />
        )}
        {activeTab === 'flashcards' && (
          <FlashcardsView data={data} setData={setData} />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-[#EAE5DC] flex justify-around pt-2 px-1 z-30"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 8px)' }}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[48px] flex-1 rounded-xl text-[11px] font-medium relative active:scale-95 transition ${
                isActive ? 'text-[#23472B] bg-[#EEF4EF]/70' : 'text-[#78716C]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label.split(' ')[0]}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="absolute top-1 right-4 w-4 h-4 rounded-full bg-[#EA580C] text-white text-[10px] flex items-center justify-center font-bold">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* iOS Safari Add to Home Screen Modal */}
      {showIOSModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div
            className="w-full max-w-md bg-white rounded-3xl border border-[#EAE5DC] shadow-xl p-6 space-y-4"
            style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#D8E8DC] text-[#2C5234] flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#1C1917]">Instalar Retém no iPhone</h3>
                  <p className="text-xs text-[#78716C]">Use em tela cheia como app nativo</p>
                </div>
              </div>
              <button
                onClick={() => dismissIOSModal(false)}
                className="p-1.5 rounded-xl text-[#78716C] hover:bg-[#F5F2EC]"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-sm text-[#44403C] bg-[#FAF8F5] rounded-2xl p-4 border border-[#EAE5DC]">
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#EEF4EF] text-[#23472B] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>
                  Abra este link no <strong>Safari</strong> e toque no botão{' '}
                  <strong className="inline-flex items-center gap-0.5">
                    Compartilhar <Share className="w-3.5 h-3.5 inline" />
                  </strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#EEF4EF] text-[#23472B] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>
                  Role o menu e toque em <strong>Adicionar à Tela de Início</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#EEF4EF] text-[#23472B] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>
                  Confirme em <strong>Adicionar</strong> para fixar o ícone <strong>Retém</strong>.
                </span>
              </li>
            </ol>

            <div className="flex gap-2">
              <button
                onClick={() => dismissIOSModal(true)}
                className="flex-1 py-2.5 rounded-xl border border-[#E5DFD5] text-xs font-medium text-[#57534E] hover:bg-[#F5F2EC]"
              >
                Não mostrar novamente
              </button>
              <button
                onClick={() => dismissIOSModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-[#2C5234] hover:bg-[#23422A] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Check className="w-4 h-4" /> Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 1. DASHBOARD VIEW
// ==========================================

function DashboardView({
  stats,
  data,
  onNavigate,
  onExportJSON,
  onExportCSV,
  onResetDemo,
  onClearAll,
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1C1917] tracking-tight">Visão Geral</h2>
          <p className="text-sm text-[#78716C] mt-0.5">
            Transforme cada questão errada em domínio de longo prazo.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onNavigate('import')}
            className="inline-flex items-center gap-2 bg-[#2C5234] hover:bg-[#23422A] text-white text-sm font-medium px-4 py-2.5 rounded-xl shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            Importar Prova / PDF
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#EAE5DC] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#78716C] uppercase tracking-wider">Taxa de Acerto</span>
            <div className="w-8 h-8 rounded-xl bg-[#EEF4EF] text-[#2C5234] flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-[#1C1917]">{stats.accuracy}%</p>
          <p className="text-xs text-[#78716C] mt-1">{data.exams.length} prova(s) registrada(s)</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE5DC] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#78716C] uppercase tracking-wider">No Caderno</span>
            <div className="w-8 h-8 rounded-xl bg-[#EDE9FE] text-[#5B21B6] flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-[#1C1917]">{stats.totalWrong}</p>
          <p className="text-xs text-[#78716C] mt-1">{stats.reviewedCount} dominada(s)</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE5DC] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#78716C] uppercase tracking-wider">Revisar Hoje</span>
            <div className="w-8 h-8 rounded-xl bg-[#FFEDD5] text-[#9A3412] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-3xl font-bold text-[#1C1917]">{stats.dueCount}</p>
          <p className="text-xs text-[#78716C] mt-1">de {stats.totalCards} flashcards</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE5DC] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#78716C] uppercase tracking-wider">Revisão Ativa</span>
            <div className="w-8 h-8 rounded-xl bg-[#E0F2FE] text-[#075985] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <button
            onClick={() => onNavigate('flashcards')}
            className="text-sm font-semibold text-[#075985] hover:underline flex items-center gap-1 mt-1"
          >
            Iniciar sessão <ArrowRight className="w-4 h-4" />
          </button>
          <p className="text-xs text-[#78716C] mt-2">Algoritmo SM-2</p>
        </div>
      </div>

      {/* Main Grid: Topics + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#EAE5DC] p-6 shadow-sm">
          <h3 className="font-semibold text-base text-[#1C1917] mb-4">Erros por Assunto</h3>
          {stats.sortedTopics.length === 0 ? (
            <div className="text-center py-8 text-sm text-[#78716C]">
              Nenhum erro registrado ainda. Importe uma prova ou carregue os exemplos.
            </div>
          ) : (
            <div className="space-y-4">
              {stats.sortedTopics.map(([topic, count]) => {
                const percent = Math.round((count / Math.max(1, stats.totalWrong)) * 100);
                return (
                  <div key={topic}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium text-[#292524]">{topic}</span>
                      <span className="text-[#78716C]">
                        {count} erro(s) ({percent}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#F5F2EC] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#84A98C] rounded-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE5DC] p-6 shadow-sm flex flex-col justify-between space-y-5">
          <div>
            <h3 className="font-semibold text-base text-[#1C1917] mb-2">Backup & Dados</h3>
            <p className="text-xs text-[#78716C] leading-relaxed mb-4">
              Todos os seus erros e flashcards ficam salvos apenas no seu navegador. Você pode exportar para o Anki ou salvar um backup JSON.
            </p>
            <div className="space-y-2">
              <button
                onClick={onExportCSV}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#F1ECE3] border border-[#EAE5DC] text-sm font-medium text-[#292524] transition"
              >
                <span className="flex items-center gap-2">
                  <Download className="w-4 h-4 text-[#2C5234]" />
                  Exportar CSV (Anki)
                </span>
                <ChevronRight className="w-4 h-4 text-[#A8A29E]" />
              </button>
              <button
                onClick={onExportJSON}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#F1ECE3] border border-[#EAE5DC] text-sm font-medium text-[#292524] transition"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#5B21B6]" />
                  Backup completo (JSON)
                </span>
                <ChevronRight className="w-4 h-4 text-[#A8A29E]" />
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EAE5DC] flex gap-2">
            <button
              onClick={onResetDemo}
              className="flex-1 text-xs font-medium py-2 rounded-lg bg-[#EEF4EF] text-[#2C5234] hover:bg-[#DFECE1] transition"
            >
              Recarregar exemplos
            </button>
            <button
              onClick={onClearAll}
              className="flex-1 text-xs font-medium py-2 rounded-lg bg-[#FEE2E2] text-[#991B1B] hover:bg-[#FECACA] transition"
            >
              Limpar tudo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 2. IMPORT PDF & QUICK ANSWER SHEET VIEW
// ==========================================

function ImportPDFView({ data, setData, onGoToNotebook }) {
  const fileInputRef = useRef(null);
  const [pdfName, setPdfName] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [isExtractingPDFKey, setIsExtractingPDFKey] = useState(false);
  const [rawText, setRawText] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [oficialKey, setOficialKey] = useState('A B C D E');
  const [myAnswers, setMyAnswers] = useState('A C C A E');
  const [feedback, setFeedback] = useState(null);

  // Separate answer-key file (PDF or image) for Medgrupo/Medsmart-style sheets with percentages
  const keyFileInputRef = useRef(null);
  const [keyFileName, setKeyFileName] = useState('');
  const [keyFile, setKeyFile] = useState(null);

  // Manual quick-add single wrong question
  const [manualTopic, setManualTopic] = useState('Pediatria');
  const [manualStem, setManualStem] = useState('');
  const [manualCorrect, setManualCorrect] = useState('B');
  const [manualSelected, setManualSelected] = useState('A');
  const [manualReason, setManualReason] = useState('Lacuna teórica');
  const [manualRule, setManualRule] = useState('');

  // AI Answer Sheet Scanner & Diagnostic states
  const sheetInputRef = useRef(null);
  const [sheetPreview, setSheetPreview] = useState(null);
  const [isScanningSheet, setIsScanningSheet] = useState(false);
  const [isDiagnosing, setIsDiagnosing] = useState(false);

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        resolve(result.split(',')[1] || '');
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleScanAnswerSheet = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSheetPreview(URL.createObjectURL(file));
    setIsScanningSheet(true);
    setFeedback({ type: 'success', msg: 'Lendo seu cartão de respostas com IA...' });

    try {
      const base64Data = await fileToBase64(file);
      const apiKey = '';
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

      const payload = {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: 'Você é um leitor óptico (OMR) de cartões de resposta do Medgrupo em 3 colunas (1-34, 35-68, 69-102). Leia coluna por coluna, ignorando linhas totalmente em branco (use X se não houver bolha preenchida). Retorne APENAS a sequência de letras marcadas (A, B, C, D, E ou X) separadas por espaço.',
              },
              {
                inlineData: {
                  mimeType: file.type || 'image/jpeg',
                  data: base64Data,
                },
              },
            ],
          },
        ],
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      const extractedText = result?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = extractedText.toUpperCase().replace(/[^A-E\s]/g, ' ').replace(/\s+/g, ' ').trim();

      if (cleaned) {
        setMyAnswers(cleaned);
        setFeedback({
          type: 'success',
          msg: `Cartão lido com sucesso! Encontrei: "${cleaned}". Confira se está certinho e clique em Filtrar Erros.`,
        });
      } else {
        setFeedback({
          type: 'error',
          msg: 'Não consegui identificar as letras na foto. Tente uma foto mais nítida ou digite manualmente.',
        });
      }
    } catch (err) {
      console.error('Erro ao ler cartão de respostas:', err);
      setFeedback({
        type: 'error',
        msg: 'Erro ao processar a imagem do cartão de respostas. Tente novamente ou preencha manualmente.',
      });
    } finally {
      setIsScanningSheet(false);
    }
  };

  const handleAIDiagnoseManual = async () => {
    if (!manualStem.trim()) {
      setFeedback({ type: 'error', msg: 'Cole o enunciado da questão primeiro para a IA diagnosticar o erro.' });
      return;
    }

    setIsDiagnosing(true);
    setFeedback({ type: 'success', msg: 'Analisando o erro, conceito-chave e gerando Regra de Ouro...' });

    try {
      const apiKey = '';
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

      const prompt = `Um estudante errou esta questão de prova.
Enunciado: ${manualStem}
Alternativa que o estudante marcou: ${manualSelected}
Gabarito oficial: ${manualCorrect}

Retorne um JSON com:
- "topic": assunto/subtema principal em português (curto, ex: "Pediatria — Kawasaki")
- "reason": exatamente uma destas opções: "Lacuna teórica", "Distrator/Pegadinha", "Distração", "Cálculo/Dose"
- "goldenRule": explicação direta e objetiva (máx. 3 frases) do conceito que ele precisa fixar e por que não cair no mesmo erro novamente.`;

      const payload = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              topic: { type: 'STRING' },
              reason: { type: 'STRING' },
              goldenRule: { type: 'STRING' },
            },
            propertyOrdering: ['topic', 'reason', 'goldenRule'],
          },
        },
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      const rawJson = result?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (rawJson) {
        const parsed = JSON.parse(rawJson);
        if (parsed.topic) setManualTopic(parsed.topic);
        if (parsed.reason) setManualReason(parsed.reason);
        if (parsed.goldenRule) setManualRule(parsed.goldenRule);
        setFeedback({
          type: 'success',
          msg: 'Diagnóstico concluído! Revise a Regra de Ouro abaixo e clique em Salvar no Caderno.',
        });
      }
    } catch (err) {
      console.error('Erro no diagnóstico IA:', err);
      setFeedback({ type: 'error', msg: 'Não foi possível gerar o diagnóstico agora. Você pode preencher manualmente.' });
    } finally {
      setIsDiagnosing(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfFile(file);
    setPdfName(file.name);
    if (!examTitle) {
      setExamTitle(file.name.replace(/\.pdf$/i, ''));
    }
    setRawText(
      `Arquivo carregado: ${file.name} (${Math.round(
        file.size / 1024
      )} KB).\n\n1. Clique em "Extrair Gabarito do PDF (IA)" para buscar o gabarito nas últimas páginas.\n2. Em seguida, envie a foto do seu cartão resposta no botão "Ler foto do cartão" ao lado.\n3. Clique em "Filtrar Erros e Gerar Flashcards" para corrigir automaticamente!`
    );
  };

  const handleExtractAnswerKeyFromPDF = async () => {
    const sourceFile = keyFile || pdfFile;
    if (!sourceFile) {
      setFeedback({ type: 'error', msg: 'Selecione primeiro o PDF da prova ou o arquivo/foto do gabarito.' });
      return;
    }

    setIsExtractingPDFKey(true);
    setFeedback({
      type: 'success',
      msg: 'Extraindo o gabarito oficial e ignorando percentuais de acertos dos alunos...',
    });

    try {
      const base64Data = await fileToBase64(sourceFile);
      const apiKey = '';
      const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

      const payload = {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `Você é um extrator de gabarito oficial de provas (como Medgrupo / Medsmart).
O arquivo contém o gabarito nas últimas páginas (ou uma foto/recorte de "Respostas e Gabarito").

REGRAS CRÍTICAS:
1. IGNORE COMPLETAMENTE qualquer percentual ou estatística de alunos (ex.: "A: 88% B: 12%", "C: 64%", "100%", "99%").
2. IGNORE páginas de "CARTÃO-RESPOSTA" em branco ou com bolinhas.
3. Procure linhas no formato "Q: 1 - R: A", "Q: 2 - R: B", "1 - A", etc. A resposta oficial é SEMPRE a letra após "R:" (NUNCA a letra que acompanha um "%").
4. Retorne APENAS a sequência das letras corretas (A, B, C, D ou E) em ordem numérica da questão 1 até a última, separadas por espaço.
Exemplo de saída válida: A B E C A B C`,
              },
              {
                inlineData: {
                  mimeType: sourceFile.type || 'application/pdf',
                  data: base64Data,
                },
              },
            ],
          },
        ],
      };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      const extractedText = result?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleaned = extractedText
        .replace(/[A-E]\s*:\s*\d+\s*%/gi, ' ')
        .toUpperCase()
        .replace(/[^A-E\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (cleaned) {
        setOficialKey(cleaned);
        setFeedback({
          type: 'success',
          msg: `Gabarito oficial extraído sem os percentuais! Confira em "Gabarito Oficial (A–E)" e clique em Filtrar Erros.`,
        });
      } else {
        setFeedback({
          type: 'error',
          msg: 'Não consegui isolar o gabarito oficial. Dica: envie apenas um print/recorte das páginas "Respostas e Gabarito" ou cole o texto daquelas páginas.',
        });
      }
    } catch (err) {
      console.error('Erro ao extrair gabarito do PDF:', err);
      setFeedback({
        type: 'error',
        msg: 'Não foi possível ler o gabarito agora. Tente enviar um print/PDF só das últimas páginas ou preencha manualmente.',
      });
    } finally {
      setIsExtractingPDFKey(false);
    }
  };

  const parseAnswers = (str) =>
    str
      .toUpperCase()
      .replace(/[^A-E]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);

  const handleCompareSheet = () => {
    const oficial = parseAnswers(oficialKey);
    const mine = parseAnswers(myAnswers);

    if (oficial.length === 0 || mine.length === 0) {
      setFeedback({ type: 'error', msg: 'Preencha pelo menos uma letra no gabarito oficial e nas suas respostas.' });
      return;
    }

    const total = Math.min(oficial.length, mine.length);
    const wrongs = [];
    let correctCount = 0;

    for (let i = 0; i < total; i++) {
      if (oficial[i] === mine[i]) {
        correctCount++;
      } else {
        wrongs.push({ number: i + 1, correct: oficial[i], selected: mine[i] });
      }
    }

    const examId = `exam-${Date.now()}`;
    const newExam = {
      id: examId,
      title: examTitle || `Prova ${new Date().toLocaleDateString('pt-BR')}`,
      createdAt: new Date().toISOString(),
      totalQuestions: total,
      correctCount,
    };

    const newQuestions = wrongs.map((w) => ({
      id: `q-${Date.now()}-${w.number}`,
      examId,
      number: w.number,
      topic: 'Revisar assunto',
      subtopic: examTitle || 'Simulado',
      stem: `Questão ${w.number} de "${newExam.title}". (Clique em editar no Caderno de Erros para colar o enunciado do PDF.)`,
      options: {},
      correctOption: w.correct,
      selectedOption: w.selected,
      isCorrect: false,
      errorReason: 'Lacuna teórica',
      goldenRule: 'Adicione aqui a regra de ouro para não errar novamente.',
      explanation: `Você marcou ${w.selected}, mas o gabarito oficial é ${w.correct}.`,
      status: 'revisar',
      createdAt: new Date().toISOString(),
    }));

    const newCards = newQuestions.map((q) => ({
      id: `fc-${q.id}`,
      questionId: q.id,
      topic: q.topic,
      front: `Questão ${q.number} (${newExam.title}): qual conceito me levou a marcar ${q.selectedOption} em vez de ${q.correctOption}?`,
      back: q.goldenRule,
      ease: 2.5,
      interval: 0,
      reps: 0,
      dueAt: new Date().toISOString(),
      lastReviewedAt: null,
    }));

    setData((prev) => ({
      exams: [newExam, ...prev.exams],
      questions: [...newQuestions, ...prev.questions],
      flashcards: [...newCards, ...prev.flashcards],
    }));

    setFeedback({
      type: 'success',
      msg: `Corrigido! ${correctCount}/${total} acertos. ${wrongs.length} erro(s) enviados automaticamente para o Caderno de Erros e Flashcards!`,
    });
  };

  const handleManualAdd = (e) => {
    e.preventDefault();
    if (!manualStem.trim()) return;

    const qId = `q-${Date.now()}`;
    const newQuestion = {
      id: qId,
      examId: 'manual',
      number: data.questions.length + 1,
      topic: manualTopic.trim() || 'Geral',
      subtopic: 'Adicionada manualmente',
      stem: manualStem.trim(),
      options: {},
      correctOption: manualCorrect,
      selectedOption: manualSelected,
      isCorrect: false,
      errorReason: manualReason,
      goldenRule: manualRule.trim() || 'Revisar o ponto de confusão principal desta questão.',
      explanation: `Você marcou ${manualSelected}; correta: ${manualCorrect}.`,
      status: 'revisar',
      createdAt: new Date().toISOString(),
    };

    const newCard = {
      id: `fc-${qId}`,
      questionId: qId,
      topic: newQuestion.topic,
      front: `${newQuestion.stem.slice(0, 180)}${newQuestion.stem.length > 180 ? '...' : ''}\n\nQual é a regra de ouro?`,
      back: newQuestion.goldenRule,
      ease: 2.5,
      interval: 0,
      reps: 0,
      dueAt: new Date().toISOString(),
      lastReviewedAt: null,
    };

    setData((prev) => ({
      ...prev,
      questions: [newQuestion, ...prev.questions],
      flashcards: [newCard, ...prev.flashcards],
    }));

    setManualStem('');
    setManualRule('');
    setFeedback({ type: 'success', msg: 'Questão adicionada ao Caderno de Erros e Flashcard criado!' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#1C1917] tracking-tight">Importar PDF & Gabarito</h2>
        <p className="text-sm text-[#78716C] mt-0.5">
          Suba seu PDF de prova, compare o gabarito e gere automaticamente seu caderno de erros.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-[#EEF4EF] border-[#C9DEC9] text-[#23472B]'
              : 'bg-[#FEE2E2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          <span>{feedback.msg}</span>
          {feedback.type === 'success' && (
            <button
              onClick={onGoToNotebook}
              className="text-xs font-semibold underline shrink-0"
            >
              Ver Caderno →
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: PDF Upload Zone */}
        <div className="bg-white rounded-2xl border border-[#EAE5DC] p-6 shadow-sm space-y-4">
          <h3 className="font-semibold text-base text-[#1C1917]">1. Arquivo da Prova (PDF)</h3>
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-[#D6CEC2] hover:border-[#84A98C] rounded-2xl p-8 text-center cursor-pointer transition bg-[#FAF8F5]"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={handleFileChange}
            />
            <div className="w-12 h-12 rounded-2xl bg-[#EEF4EF] text-[#2C5234] flex items-center justify-center mx-auto mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium text-[#292524]">
              {pdfName ? pdfName : 'Clique para selecionar o PDF da prova'}
            </p>
            <p className="text-xs text-[#78716C] mt-1">Processamento local rápido e privado</p>
          </div>

          {pdfFile && (
            <button
              type="button"
              onClick={handleExtractAnswerKeyFromPDF}
              disabled={isExtractingPDFKey}
              className="w-full py-2.5 rounded-xl bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#5B21B6] text-xs font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isExtractingPDFKey ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Extraindo gabarito (ignorando %)...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Extrair Gabarito do PDF (IA)
                </>
              )}
            </button>
          )}

          {/* Optional dedicated answer-key file (PDF/print of last pages) */}
          <div className="pt-2 border-t border-[#EAE5DC] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#57534E]">
                Gabarito separado (opcional — PDF ou foto das últimas páginas)
              </span>
              <button
                type="button"
                onClick={() => keyFileInputRef.current?.click()}
                className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#F1ECE3] border border-[#E5DFD5] text-[#292524] transition"
              >
                {keyFileName ? 'Trocar gabarito' : 'Enviar gabarito'}
              </button>
              <input
                ref={keyFileInputRef}
                type="file"
                accept=".pdf,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setKeyFile(f);
                  setKeyFileName(f.name);
                }}
              />
            </div>
            {keyFile && (
              <button
                type="button"
                onClick={handleExtractAnswerKeyFromPDF}
                disabled={isExtractingPDFKey}
                className="w-full py-2 rounded-xl bg-[#EEF4EF] hover:bg-[#DFECE1] text-[#23472B] text-xs font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Extrair do arquivo de gabarito ({keyFileName})
              </button>
            )}
          </div>

          {rawText && (
            <textarea
              readOnly
              value={rawText}
              rows={5}
              className="w-full text-xs bg-[#FAF8F5] border border-[#EAE5DC] rounded-xl p-3 text-[#57534E] font-mono"
            />
          )}
        </div>

        {/* Right: Quick Answer Sheet Compare */}
        <div className="bg-white rounded-2xl border border-[#EAE5DC] p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-base text-[#1C1917]">2. Correção Rápida de Gabarito</h3>
            <button
              type="button"
              onClick={() => sheetInputRef.current?.click()}
              disabled={isScanningSheet}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#5B21B6] transition flex items-center gap-1.5 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isScanningSheet ? 'Lendo foto...' : 'Ler foto do cartão'}
            </button>
            <input
              ref={sheetInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleScanAnswerSheet}
            />
          </div>

          {sheetPreview && (
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#FAF8F5] border border-[#EAE5DC]">
              <img
                src={sheetPreview}
                alt="Cartão de respostas"
                className="w-12 h-12 rounded-lg object-cover border border-[#E5DFD5]"
              />
              <div className="text-xs text-[#57534E]">
                <p className="font-medium text-[#292524]">
                  {isScanningSheet ? 'Analisando marcações com IA...' : 'Cartão processado'}
                </p>
                <p>Você pode ajustar manualmente as letras abaixo se precisar.</p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">Nome da prova / simulado</label>
            <input
              type="text"
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="Ex.: Simulado ENARE 2026"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#84A98C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Gabarito Oficial (A–E)</label>
              <input
                type="text"
                value={oficialKey}
                onChange={(e) => setOficialKey(e.target.value)}
                placeholder="A B C D E"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#84A98C]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#57534E] mb-1">Suas Respostas (A–E)</label>
              <input
                type="text"
                value={myAnswers}
                onChange={(e) => setMyAnswers(e.target.value)}
                placeholder="A C C A E"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#84A98C]"
              />
            </div>
          </div>

          <button
            onClick={handleCompareSheet}
            className="w-full py-3 rounded-xl bg-[#2C5234] hover:bg-[#23422A] text-white text-sm font-semibold shadow-sm transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            Filtrar Erros e Gerar Flashcards
          </button>
        </div>
      </div>

      {/* Quick Manual Add from PDF */}
      <form
        onSubmit={handleManualAdd}
        className="bg-white rounded-2xl border border-[#EAE5DC] p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base text-[#1C1917]">Ou adicione uma questão específica do PDF</h3>
          <span className="text-xs px-2.5 py-1 rounded-full bg-[#EDE9FE] text-[#5B21B6] font-medium">
            Cria card automático
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#57534E] mb-1">Assunto / Tema</label>
            <input
              type="text"
              value={manualTopic}
              onChange={(e) => setManualTopic(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">Você marcou / Oficial</label>
            <div className="flex gap-2">
              <select
                value={manualSelected}
                onChange={(e) => setManualSelected(e.target.value)}
                className="flex-1 px-2 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] text-sm"
              >
                {['A', 'B', 'C', 'D', 'E'].map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
              <span className="self-center text-xs text-[#78716C]">vs</span>
              <select
                value={manualCorrect}
                onChange={(e) => setManualCorrect(e.target.value)}
                className="flex-1 px-2 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] text-sm"
              >
                {['A', 'B', 'C', 'D', 'E'].map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-1">Motivo do erro</label>
            <select
              value={manualReason}
              onChange={(e) => setManualReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] text-sm"
            >
              {ERROR_REASONS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </div>
        </div>

        <textarea
          value={manualStem}
          onChange={(e) => setManualStem(e.target.value)}
          rows={2}
          placeholder="Cole aqui o enunciado da questão..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] text-sm"
        />

        <textarea
          value={manualRule}
          onChange={(e) => setManualRule(e.target.value)}
          rows={2}
          placeholder="Regra de ouro / O que não posso esquecer na próxima prova..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5DFD5] bg-[#FAF8F5] text-sm"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAIDiagnoseManual}
            disabled={isDiagnosing}
            className="px-4 py-2.5 rounded-xl bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#5B21B6] text-sm font-semibold transition flex items-center gap-2 disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {isDiagnosing ? 'Diagnosticando erro...' : 'Diagnosticar com IA'}
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white text-sm font-medium transition"
          >
            Salvar no Caderno + Gerar Flashcard
          </button>
        </div>
      </form>
    </div>
  );
}

// ==========================================
// 3. ERROR NOTEBOOK VIEW
// ==========================================

function ErrorNotebookView({ data, setData, onGoToFlashcards }) {
  const [filterReason, setFilterReason] = useState('ALL');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editRule, setEditRule] = useState('');
  const [editTopic, setEditTopic] = useState('');

  const wrongQuestions = useMemo(() => {
    return data.questions.filter((q) => {
      if (q.isCorrect) return false;
      if (filterReason !== 'ALL' && q.errorReason !== filterReason) return false;
      if (
        search.trim() &&
        !`${q.topic} ${q.stem} ${q.goldenRule}`.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [data.questions, filterReason, search]);

  const toggleStatus = (id) => {
    setData((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === id ? { ...q, status: q.status === 'dominado' ? 'revisar' : 'dominado' } : q
      ),
    }));
  };

  const deleteQuestion = (id) => {
    setData((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id),
      flashcards: prev.flashcards.filter((fc) => fc.questionId !== id),
    }));
  };

  const startEdit = (q) => {
    setEditingId(q.id);
    setEditRule(q.goldenRule || '');
    setEditTopic(q.topic || '');
  };

  const saveEdit = (id) => {
    setData((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === id ? { ...q, goldenRule: editRule, topic: editTopic } : q
      ),
      flashcards: prev.flashcards.map((fc) =>
        fc.questionId === id ? { ...fc, back: editRule, topic: editTopic } : fc
      ),
    }));
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#1C1917] tracking-tight">Caderno de Erros</h2>
          <p className="text-sm text-[#78716C] mt-0.5">
            {wrongQuestions.length} questão(ões) para blindar contra o mesmo erro.
          </p>
        </div>
        <button
          onClick={onGoToFlashcards}
          className="inline-flex items-center gap-2 bg-[#EEF4EF] hover:bg-[#DFECE1] text-[#23472B] text-sm font-medium px-4 py-2.5 rounded-xl transition"
        >
          <Layers className="w-4 h-4" />
          Revisar Flashcards
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#A8A29E] absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por assunto, enunciado ou regra de ouro..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#EAE5DC] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#84A98C]"
          />
        </div>
        <select
          value={filterReason}
          onChange={(e) => setFilterReason(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-[#EAE5DC] bg-white text-sm text-[#292524]"
        >
          <option value="ALL">Todos os motivos</option>
          {ERROR_REASONS.map((r) => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
      </div>

      {/* List */}
      <div className="space-y-4">
        {wrongQuestions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EAE5DC] p-10 text-center text-sm text-[#78716C]">
            Nenhum erro encontrado com esses filtros.
          </div>
        ) : (
          wrongQuestions.map((q) => (
            <div
              key={q.id}
              className={`bg-white rounded-2xl border p-5 shadow-sm transition ${
                q.status === 'dominado' ? 'border-[#C9DEC9] opacity-85' : 'border-[#EAE5DC]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#F5F2EC] text-[#44403C]">
                    #{q.number}
                  </span>
                  <span className="text-xs font-semibold text-[#292524]">{q.topic}</span>
                  <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${getReasonStyle(q.errorReason)}`}>
                    {q.errorReason}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleStatus(q.id)}
                    className={`text-xs font-medium px-3 py-1.5 rounded-lg flex items-center gap-1 transition ${
                      q.status === 'dominado'
                        ? 'bg-[#EEF4EF] text-[#2C5234]'
                        : 'bg-[#FAF8F5] text-[#57534E] hover:bg-[#F1ECE3]'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {q.status === 'dominado' ? 'Dominado' : 'Marcar dominado'}
                  </button>
                  <button
                    onClick={() => startEdit(q)}
                    className="p-1.5 rounded-lg text-[#78716C] hover:bg-[#F5F2EC]"
                    title="Editar regra de ouro"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => deleteQuestion(q.id)}
                    className="p-1.5 rounded-lg text-[#78716C] hover:bg-[#FEE2E2] hover:text-[#991B1B]"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-sm text-[#292524] leading-relaxed mb-3">{q.stem}</p>

              <div className="flex items-center gap-3 text-xs mb-4">
                <span className="inline-flex items-center gap-1 text-[#991B1B] bg-[#FEE2E2] px-2.5 py-1 rounded-lg font-medium">
                  <XCircle className="w-3.5 h-3.5" /> Você marcou: {q.selectedOption}
                </span>
                <span className="inline-flex items-center gap-1 text-[#23472B] bg-[#EEF4EF] px-2.5 py-1 rounded-lg font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Gabarito: {q.correctOption}
                </span>
              </div>

              {editingId === q.id ? (
                <div className="space-y-2 bg-[#FAF8F5] p-3 rounded-xl border border-[#EAE5DC]">
                  <input
                    value={editTopic}
                    onChange={(e) => setEditTopic(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E5DFD5] bg-white text-xs font-medium"
                    placeholder="Assunto"
                  />
                  <textarea
                    value={editRule}
                    onChange={(e) => setEditRule(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5DFD5] bg-white text-sm"
                    placeholder="Regra de ouro..."
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setEditingId(null)}
                      className="text-xs px-3 py-1.5 rounded-lg text-[#57534E] hover:bg-[#EAE5DC]"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={() => saveEdit(q.id)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-[#2C5234] text-white font-medium flex items-center gap-1"
                    >
                      <Save className="w-3.5 h-3.5" /> Salvar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-[#FAF8F5] border-l-4 border-[#84A98C] rounded-r-xl p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#2C5234] mb-1">
                    Regra de Ouro
                  </p>
                  <p className="text-sm text-[#44403C] leading-relaxed">{q.goldenRule}</p>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ==========================================
// 4. FLASHCARDS (SM-2) VIEW
// ==========================================

function FlashcardsView({ data, setData }) {
  const [flipped, setFlipped] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const deck = useMemo(() => {
    const now = new Date();
    const list = showAll
      ? data.flashcards
      : data.flashcards.filter((fc) => new Date(fc.dueAt) <= now);
    return [...list].sort((a, b) => new Date(a.dueAt) - new Date(b.dueAt));
  }, [data.flashcards, showAll]);

  const currentCard = deck[0];

  const handleRate = (quality) => {
    if (!currentCard) return;
    const updated = calculateSM2(currentCard, quality);
    setData((prev) => ({
      ...prev,
      flashcards: prev.flashcards.map((fc) => (fc.id === updated.id ? updated : fc)),
    }));
    setFlipped(false);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#1C1917] tracking-tight">Flashcards (SM-2)</h2>
          <p className="text-sm text-[#78716C] mt-0.5">
            {deck.length} card(s) {showAll ? 'no total' : 'para revisar hoje'}.
          </p>
        </div>
        <button
          onClick={() => {
            setShowAll((s) => !s);
            setFlipped(false);
          }}
          className="text-xs font-medium px-3 py-2 rounded-xl bg-white border border-[#EAE5DC] text-[#44403C] hover:bg-[#F5F2EC]"
        >
          {showAll ? 'Mostrar só pendentes' : 'Praticar todos'}
        </button>
      </div>

      {!currentCard ? (
        <div className="bg-white rounded-3xl border border-[#EAE5DC] p-12 text-center shadow-sm space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#EEF4EF] text-[#2C5234] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-[#1C1917]">Tudo revisado por hoje!</h3>
          <p className="text-sm text-[#78716C]">
            Você concluiu todos os flashcards agendados para agora. Volte amanhã para a próxima repetição espaçada.
          </p>
          {data.flashcards.length > 0 && (
            <button
              onClick={() => setShowAll(true)}
              className="px-5 py-2.5 rounded-xl bg-[#2C5234] text-white text-sm font-medium"
            >
              Revisar todos mesmo assim
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Interactive Card */}
          <div
            onClick={() => setFlipped((f) => !f)}
            className="min-h-[300px] bg-white rounded-3xl border border-[#EAE5DC] shadow-sm p-8 flex flex-col justify-between cursor-pointer hover:border-[#C5D5C7] transition select-none"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#EDE9FE] text-[#5B21B6]">
                {currentCard.topic}
              </span>
              <span className="text-xs text-[#A8A29E] flex items-center gap-1">
                <RotateCcw className="w-3.5 h-3.5" />
                {flipped ? 'Verso (Regra de Ouro)' : 'Clique para ver resposta'}
              </span>
            </div>

            <div className="py-8 text-center">
              <p className="text-base md:text-lg font-medium text-[#1C1917] whitespace-pre-line leading-relaxed">
                {flipped ? currentCard.back : currentCard.front}
              </p>
            </div>

            <div className="text-center text-xs text-[#A8A29E]">
              Próxima revisão prevista: {formatRelativeDate(currentCard.dueAt)} • Ease {currentCard.ease}
            </div>
          </div>

          {/* Rating Controls */}
          {flipped ? (
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              <button
                onClick={() => handleRate(1)}
                className="py-3 rounded-2xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] font-semibold text-sm transition flex flex-col items-center"
              >
                <span>Errei</span>
                <span className="text-[11px] font-normal opacity-80">1 dia</span>
              </button>
              <button
                onClick={() => handleRate(2)}
                className="py-3 rounded-2xl bg-[#FFEDD5] hover:bg-[#FED7AA] text-[#9A3412] font-semibold text-sm transition flex flex-col items-center"
              >
                <span>Difícil</span>
                <span className="text-[11px] font-normal opacity-80">Curto</span>
              </button>
              <button
                onClick={() => handleRate(3)}
                className="py-3 rounded-2xl bg-[#EEF4EF] hover:bg-[#DFECE1] text-[#23472B] font-semibold text-sm transition flex flex-col items-center"
              >
                <span>Bom</span>
                <span className="text-[11px] font-normal opacity-80">
                  {currentCard.interval === 0 ? '1 dia' : currentCard.interval === 1 ? '3 dias' : `${Math.round(currentCard.interval * currentCard.ease)}d`}
                </span>
              </button>
              <button
                onClick={() => handleRate(4)}
                className="py-3 rounded-2xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#075985] font-semibold text-sm transition flex flex-col items-center"
              >
                <span>Fácil</span>
                <span className="text-[11px] font-normal opacity-80">
                  {currentCard.interval === 0 ? '4 dias' : `${Math.round(currentCard.interval * currentCard.ease * 1.3)}d`}
                </span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setFlipped(true)}
              className="w-full py-3.5 rounded-2xl bg-[#2C5234] hover:bg-[#23422A] text-white font-semibold text-sm shadow-sm transition"
            >
              Mostrar Resposta
            </button>
          )}
        </div>
      )}
    </div>
  );
}
