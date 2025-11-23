
import React, { useState, useEffect, useRef } from 'react';
import { Book, GraduationCap, Calculator, ChevronRight, Menu, X, Atom, Moon, Sun, CheckCircle, Cloud, Upload, Download, Copy, Check } from 'lucide-react';
import { CURRICULUM } from './constants';
import { Topic, SubTopic, TabType, LessonContent, QuizQuestion, PracticeProblem, UserProgress } from './types';
import * as GeminiService from './services/geminiService';
import LessonView from './components/LessonView';
import QuizView from './components/QuizView';
import PracticeView from './components/PracticeView';

const App: React.FC = () => {
  const [selectedTopic, setSelectedTopic] = useState<Topic>(CURRICULUM[0]);
  const [selectedSubTopic, setSelectedSubTopic] = useState<SubTopic>(CURRICULUM[0].subTopics[0]);
  const [activeTab, setActiveTab] = useState<TabType>('theory');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  // Content State
  const [lesson, setLesson] = useState<LessonContent | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[] | null>(null);
  const [problem, setProblem] = useState<PracticeProblem | null>(null);

  // User Progress State (XP Removed)
  const [progress, setProgress] = useState<UserProgress>({
    completedLessons: [],
    quizScores: {},
  });

  // Sync State
  const [syncCode, setSyncCode] = useState("");
  const [importCode, setImportCode] = useState("");
  const [copySuccess, setCopySuccess] = useState(false);

  // Loading States
  const [loading, setLoading] = useState(false);

  // Refs
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Theme
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    } else {
      setIsDarkMode(false);
      document.documentElement.classList.remove('dark');
    }

    // Progress
    const savedProgress = localStorage.getItem('chemProgress');
    if (savedProgress) {
      try {
        const parsed = JSON.parse(savedProgress);
        // Migration: remove xp if present from old saves
        const { xp, ...cleanProgress } = parsed; 
        setProgress(cleanProgress);
      } catch (e) {
        console.error("Failed to parse progress", e);
      }
    }

    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (mobile) setIsSidebarOpen(false);
      else setIsSidebarOpen(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    localStorage.setItem('chemProgress', JSON.stringify(progress));
  }, [progress]);

  // Scroll to top when topic or tab changes
  useEffect(() => {
    if (scrollContainerRef.current) {
      // Immediate reset attempt
      scrollContainerRef.current.scrollTop = 0;
      
      // Delayed reset to ensure it happens after layout shifts/content loading
      const timer = setTimeout(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0;
        }
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [selectedSubTopic.id, activeTab]);

  const toggleDarkMode = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  useEffect(() => {
    const loadContent = async () => {
      setLoading(true);
      setLesson(null);
      setQuizQuestions(null);
      setProblem(null);
      
      try {
        if (activeTab === 'theory') {
          const data = await GeminiService.generateLesson(selectedTopic.title, selectedSubTopic.title);
          setLesson(data);
        } else if (activeTab === 'quiz') {
           const data = await GeminiService.generateQuiz(selectedSubTopic.title);
           setQuizQuestions(data);
        } else if (activeTab === 'practice') {
           const data = await GeminiService.generatePracticeProblem(selectedSubTopic.title);
           setProblem(data);
        }
      } catch (error) {
        console.error("Failed to load content", error);
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, [selectedSubTopic, activeTab]);

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
  };

  const handleManualRetry = async () => {
      setLoading(true);
      try {
          if (activeTab === 'theory') {
              const data = await GeminiService.generateLesson(selectedTopic.title, selectedSubTopic.title);
              setLesson(data);
          } else if (activeTab === 'quiz') {
              const data = await GeminiService.generateQuiz(selectedSubTopic.title);
              setQuizQuestions(data);
          } else if (activeTab === 'practice') {
               const data = await GeminiService.generatePracticeProblem(selectedSubTopic.title);
               setProblem(data);
          }
      } catch (e) {
          console.error(e);
      } finally {
          setLoading(false);
      }
  };

  const handleLessonComplete = () => {
    if (!progress.completedLessons.includes(selectedSubTopic.id)) {
      setProgress(prev => ({
        ...prev,
        completedLessons: [...prev.completedLessons, selectedSubTopic.id],
      }));
    }
  };

  const handleQuizComplete = (score: number, total: number) => {
    const currentBest = progress.quizScores[selectedSubTopic.id] || 0;
    if (score > currentBest) {
       setProgress(prev => ({
         ...prev,
         quizScores: { ...prev.quizScores, [selectedSubTopic.id]: score },
       }));
    }
  };

  const openSyncModal = () => {
    setSyncCode(btoa(JSON.stringify(progress)));
    setImportCode("");
    setCopySuccess(false);
    setIsSyncModalOpen(true);
  };

  const handleImportProgress = () => {
    try {
      const decoded = atob(importCode);
      const newProgress = JSON.parse(decoded);
      if (newProgress.completedLessons && newProgress.quizScores) {
        // Clean up potential old XP data during import
        const { xp, ...cleanNewProgress } = newProgress;
        setProgress(cleanNewProgress);
        setIsSyncModalOpen(false);
        alert("Sikeres szinkronizálás!");
      } else {
        throw new Error("Invalid structure");
      }
    } catch (e) {
      alert("Érvénytelen kód!");
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(syncCode);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 overflow-hidden">
      
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-30 backdrop-blur-sm animate-fade-in"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {isSyncModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 transform transition-all animate-scale-in">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Cloud className="w-5 h-5 text-teal-500" />
                Szinkronizáció
              </h3>
              <button onClick={() => setIsSyncModalOpen(false)} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Jelenlegi állapot mentése
                </label>
                <div className="flex gap-2">
                  <input 
                    readOnly 
                    value={syncCode} 
                    className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-600 dark:text-slate-400 focus:outline-none"
                  />
                  <button 
                    onClick={copyToClipboard}
                    className="p-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg transition"
                    title="Másolás"
                  >
                    {copySuccess ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Állapot betöltése
                </label>
                <input 
                  value={importCode}
                  onChange={(e) => setImportCode(e.target.value)}
                  placeholder="Illeszd be a kódot..."
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 mb-3 transition-shadow"
                />
                <button 
                  onClick={handleImportProgress}
                  disabled={!importCode}
                  className="w-full py-2.5 bg-slate-900 dark:bg-slate-700 text-white rounded-lg font-medium hover:bg-slate-800 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  Betöltés és Felülírás
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <aside 
        className={`
          fixed lg:static inset-y-0 left-0 z-40
          w-80 bg-slate-900 text-slate-300 flex flex-col transition-transform duration-300 ease-in-out border-r border-slate-800 shadow-2xl lg:shadow-none
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-80'}
        `}
      >
        <div className="p-6 border-b border-slate-800 flex items-center gap-3 shrink-0">
          <div className="bg-gradient-to-br from-teal-400 to-teal-600 p-2.5 rounded-xl shadow-lg shadow-teal-900/30">
              <Atom className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Kémia Mester</h1>
            <p className="text-xs text-slate-400 font-medium">Érettségi Felkészítő</p>
          </div>
          {isMobile && (
            <button onClick={() => setIsSidebarOpen(false)} className="ml-auto text-slate-400 hover:text-white transition-colors">
              <X className="w-6 h-6" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin scrollbar-thumb-slate-700">
          {CURRICULUM.map((topic) => (
            <div key={topic.id} className="animate-fade-in">
              <h2 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3 px-2">
                {topic.title}
              </h2>
              <ul className="space-y-1">
                {topic.subTopics.map((sub) => {
                  const isActive = selectedSubTopic.id === sub.id;
                  const isCompleted = progress.completedLessons.includes(sub.id);
                  const score = progress.quizScores[sub.id];

                  return (
                    <li key={sub.id}>
                      <button
                        onClick={() => {
                          setSelectedTopic(topic);
                          setSelectedSubTopic(sub);
                          setActiveTab('theory'); 
                          if (isMobile) setIsSidebarOpen(false);
                        }}
                        className={`
                          w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center justify-between group relative overflow-hidden
                          ${isActive 
                            ? 'bg-teal-900/40 text-teal-300 border border-teal-800/50 shadow-inner' 
                            : 'hover:bg-slate-800 hover:text-white text-slate-400'
                          }
                        `}
                      >
                        {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-teal-500 rounded-l-lg"></div>}
                        <span className="truncate pr-2 flex-1 relative z-10">{sub.title}</span>
                        <div className="flex items-center gap-2 relative z-10">
                          {score !== undefined && (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${score === 5 ? 'bg-yellow-500/20 text-yellow-500' : 'bg-slate-700 text-slate-400'}`}>
                              {score}/5
                            </span>
                          )}
                          {isCompleted && <CheckCircle className="w-3.5 h-3.5 text-teal-500" />}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-900/50 shrink-0">
          <button 
            onClick={openSyncModal}
            className="w-full flex items-center justify-center gap-2 p-3 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 hover:text-white transition-all duration-200 group"
          >
             <Cloud className="w-5 h-5 text-teal-500 group-hover:scale-110 transition-transform" />
             <span className="font-medium text-sm">Mentés & Szinkronizálás</span>
          </button>
        </div>
      </aside>

      <main className={`flex-1 flex flex-col h-screen overflow-hidden w-full transition-colors duration-300`}>
        
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 lg:px-8 shrink-0 z-20 shadow-sm relative transition-colors duration-300">
           <div className="flex items-center gap-4">
             {!isSidebarOpen && (
               <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg lg:hidden transition-colors">
                 <Menu className="w-6 h-6" />
               </button>
             )}
             <div>
                <h2 className="text-lg lg:text-xl font-bold text-slate-900 dark:text-white truncate max-w-[200px] lg:max-w-md">
                  {selectedSubTopic.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                  {selectedTopic.title}
                </p>
             </div>
           </div>
           
           <div className="flex items-center gap-3 lg:gap-6">
             <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {[
                    { id: 'theory', icon: Book, label: 'Elmélet', activeClass: 'text-slate-900 dark:text-white' },
                    { id: 'practice', icon: Calculator, label: 'Gyakorlás', activeClass: 'text-indigo-700 dark:text-indigo-300' },
                    { id: 'quiz', icon: GraduationCap, label: 'Teszt', activeClass: 'text-teal-700 dark:text-teal-300' }
                ].map((tab) => (
                    <button 
                        key={tab.id}
                        onClick={() => handleTabChange(tab.id as TabType)}
                        className={`flex items-center gap-2 px-3 lg:px-4 py-1.5 rounded-md text-sm font-medium transition-all duration-200 ${
                            activeTab === tab.id 
                            ? `bg-white dark:bg-slate-700 shadow-sm ${tab.activeClass}` 
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                    >
                        <tab.icon className="w-4 h-4" />
                        <span className="hidden sm:inline">{tab.label}</span>
                    </button>
                ))}
             </div>

             <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 hidden sm:block"></div>

             <button 
               onClick={toggleDarkMode}
               className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-all duration-200 hover:rotate-12"
             >
               {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
             </button>
           </div>
        </header>

        <div 
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto p-4 lg:p-8 bg-slate-50 dark:bg-slate-950 scroll-smooth transition-colors duration-300"
        >
          <div className="max-w-5xl mx-auto h-full relative">
            {activeTab === 'theory' && (
              <LessonView 
                lesson={lesson} 
                loading={loading} 
                isCompleted={progress.completedLessons.includes(selectedSubTopic.id)}
                onComplete={handleLessonComplete}
                onRegenerate={handleManualRetry}
                isDarkMode={isDarkMode}
              />
            )}
            {activeTab === 'quiz' && (
              <QuizView 
                questions={quizQuestions} 
                loading={loading} 
                onRetry={handleManualRetry} 
                onComplete={(score) => handleQuizComplete(score, 5)}
              />
            )}
            {activeTab === 'practice' && (
              <PracticeView 
                problem={problem} 
                loading={loading} 
                onGenerate={handleManualRetry} 
                isDarkMode={isDarkMode}
              />
            )}
          </div>
        </div>

      </main>
    </div>
  );
};

export default App;
