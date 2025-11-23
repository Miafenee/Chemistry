
import React, { useState, useEffect } from 'react';
import { LessonContent, LessonVisual } from '../types';
import { BookOpen, CheckCircle, Check, RefreshCw, ArrowRight, Image as ImageIcon, Loader2, ZoomIn, X, AlertTriangle } from 'lucide-react';
import ChatInterface from './ChatInterface';
import MathRenderer from './MathRenderer';
import SmilesRenderer from './SmilesRenderer';
import * as GeminiService from '../services/geminiService';

interface LessonViewProps {
  lesson: LessonContent | null;
  loading: boolean;
  isCompleted: boolean;
  onComplete: () => void;
  onRegenerate: () => void;
  isDarkMode?: boolean;
}

const LessonView: React.FC<LessonViewProps> = ({ lesson, loading, isCompleted, onComplete, onRegenerate, isDarkMode = false }) => {
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<Record<string, string>>({});
  const [loadingImages, setLoadingImages] = useState<Record<string, boolean>>({});
  const [errorImages, setErrorImages] = useState<Record<string, boolean>>({});
  
  // Lightbox State
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Reset state when lesson changes
  useEffect(() => {
    setGeneratedImages({});
    setLoadingImages({});
    setErrorImages({});
    setSelectedImage(null);
  }, [lesson]);

  // Effect to trigger image generation for prompts
  useEffect(() => {
    if (!lesson || !lesson.visuals) return;

    lesson.visuals.forEach(async (visual) => {
      if (visual.type === 'image_prompt' && !generatedImages[visual.id] && !loadingImages[visual.id] && !errorImages[visual.id]) {
        setLoadingImages(prev => ({ ...prev, [visual.id]: true }));
        try {
          const base64Image = await GeminiService.generateDiagramImage(visual.content);
          if (base64Image) {
            setGeneratedImages(prev => ({ ...prev, [visual.id]: base64Image }));
          } else {
             // Null means timeout or fail
             setErrorImages(prev => ({ ...prev, [visual.id]: true }));
          }
        } catch (e) {
          console.error("Failed to generate image for visual", visual.id, e);
          setErrorImages(prev => ({ ...prev, [visual.id]: true }));
        } finally {
          setLoadingImages(prev => ({ ...prev, [visual.id]: false }));
        }
      }
    });
  }, [lesson, errorImages]);

  const handleRetryImage = (visualId: string) => {
    setErrorImages(prev => ({ ...prev, [visualId]: false }));
  };

  const handleRegenerateClick = () => {
    if (confirmRegen) {
      onRegenerate();
      setConfirmRegen(false);
    } else {
      setConfirmRegen(true);
      setTimeout(() => setConfirmRegen(false), 3000);
    }
  };

  const renderVisual = (visual: LessonVisual) => {
    const isLoadingImage = loadingImages[visual.id];
    const hasError = errorImages[visual.id];
    const imageSrc = generatedImages[visual.id];

    return (
      <div key={`vis-${visual.id}`} className="my-8 flex flex-col items-center w-full">
        <div className="bg-white dark:bg-slate-900/50 p-2 rounded-xl border border-slate-200 dark:border-slate-700 shadow-md w-full overflow-hidden flex justify-center transition-colors duration-300 min-h-[300px] relative group">
          
          {visual.type === 'smiles' && (
            <SmilesRenderer smiles={visual.content} isDarkMode={isDarkMode} />
          )}

          {visual.type === 'image_prompt' && (
            <>
              {isLoadingImage && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800 animate-pulse">
                    <ImageIcon className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-2" />
                    <span className="text-xs text-slate-400">Ábra generálása... (max 45s)</span>
                  </div>
              )}
              
              {hasError && !isLoadingImage && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/10">
                  <AlertTriangle className="w-8 h-8 text-red-400 mb-2" />
                  <span className="text-xs text-red-500 mb-2">Nem sikerült betölteni az ábrát.</span>
                  <button 
                    onClick={() => handleRetryImage(visual.id)}
                    className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    Próbáld újra
                  </button>
                </div>
              )}

              {!isLoadingImage && !hasError && imageSrc && (
                <div className="relative w-full flex justify-center cursor-zoom-in" onClick={() => setSelectedImage(imageSrc)}>
                  <img 
                    src={imageSrc} 
                    alt={visual.caption} 
                    className="max-w-full h-auto rounded-lg animate-fade-in object-contain"
                    style={{ maxHeight: '400px' }}
                  />
                  <div className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                      <ZoomIn className="w-4 h-4 text-white" />
                  </div>
                </div>
              )}

              {!isLoadingImage && !hasError && !imageSrc && (
                <div className="flex flex-col items-center justify-center h-64 w-full text-slate-400">
                    <Loader2 className="w-8 h-8 animate-spin mb-2" />
                    <span className="text-sm">Ábra betöltése...</span>
                </div>
              )}
            </>
          )}
        </div>
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400 italic font-medium text-center max-w-lg">
          <MathRenderer text={visual.caption} />
        </p>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-8 animate-fade-in">
        <div className="relative">
            <div className="w-16 h-16 bg-teal-100 dark:bg-teal-900/30 rounded-full animate-ping absolute inset-0 opacity-75"></div>
            <div className="w-16 h-16 bg-teal-500 rounded-full flex items-center justify-center relative z-10 shadow-xl">
                <BookOpen className="w-8 h-8 text-white animate-pulse" />
            </div>
        </div>
        <div className="space-y-3 w-full max-w-md text-center">
            <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-teal-500 animate-progress w-1/2"></div>
            </div>
            <p className="text-slate-500 dark:text-slate-400 font-medium">Emelt szintű tananyag generálása...</p>
        </div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="flex flex-col items-center justify-center h-96 text-slate-500 dark:text-slate-400 animate-fade-in">
        <div className="bg-slate-100 dark:bg-slate-800 p-6 rounded-full mb-6 shadow-inner">
            <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600" />
        </div>
        <p className="text-lg font-medium">Válassz egy témát a bal oldali menüből.</p>
      </div>
    );
  }

  const renderContent = (text: string) => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    const usedVisualIds = new Set<string>();
    
    let tableBuffer: string[] = [];
    
    const flushTable = (keyPrefix: number) => {
      if (tableBuffer.length === 0) return null;
      
      const rows = tableBuffer.map(row => 
        row.split('|').map(cell => cell.trim()).filter(cell => cell !== '')
      ).filter(row => row.length > 0);

      // Simple Markdown table rendering
      const headerRow = rows[0];
      const bodyRows = rows.slice(2); // Skip header and separator row (assumed index 1)

      const table = (
        <div key={`table-${keyPrefix}`} className="my-6 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-700 uppercase bg-slate-100 dark:bg-slate-800 dark:text-slate-400">
              <tr>
                {headerRow.map((h, i) => (
                  <th key={i} className="px-6 py-3 font-bold"><MathRenderer text={h} /></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((row, rI) => (
                <tr key={rI} className="bg-white border-b dark:bg-slate-900 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  {row.map((cell, cI) => (
                    <td key={cI} className="px-6 py-4 text-slate-700 dark:text-slate-300"><MathRenderer text={cell} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      
      tableBuffer = [];
      return table;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // Table detection (Line starts and ends with |)
      if (line.startsWith('|') && line.endsWith('|')) {
        tableBuffer.push(line);
        continue;
      } else if (tableBuffer.length > 0) {
        // End of table block
        elements.push(flushTable(i)!);
      }

      if (!line) {
        elements.push(<div key={i} className="h-4"></div>);
        continue;
      }
      
      // Visuals
      const visualMatch = line.match(/\[VISUAL:(\d+)\]/);
      if (visualMatch) {
        const visualIndex = visualMatch[1];
        const visual = lesson.visuals?.find(v => v.id === visualIndex);
        
        if (visual) {
          usedVisualIds.add(visual.id);
          elements.push(renderVisual(visual));
          continue;
        }
      }

      // Headers
      // Fix: Check for headers even if they are inside a list (AI error: "* #### Header")
      let processedLine = line;
      let isHeaderFromList = false;
      
      if (line.match(/^[-*]\s+#+/)) {
        processedLine = line.replace(/^[-*]\s+/, '');
        isHeaderFromList = true;
      }

      const headerMatch = processedLine.match(/^(#{1,6})\s*(.*)$/);
      if (headerMatch) {
        const level = headerMatch[1].length;
        const content = headerMatch[2];
        const headerContent = <MathRenderer text={content} />;
        
        switch(level) {
          case 1: elements.push(<h1 key={i} className="text-4xl font-extrabold text-slate-900 dark:text-white mb-8 mt-4 tracking-tight">{headerContent}</h1>); break;
          case 2: elements.push(<h2 key={i} className="text-2xl font-bold text-slate-800 dark:text-slate-200 mt-10 mb-6 pb-2 border-b border-slate-200 dark:border-slate-800">{headerContent}</h2>); break;
          case 3: elements.push(<h3 key={i} className="text-xl font-bold text-teal-700 dark:text-teal-400 mt-8 mb-4 flex items-center gap-2">{headerContent}</h3>); break;
          case 4: elements.push(<h4 key={i} className="text-lg font-bold text-slate-700 dark:text-slate-300 mt-6 mb-3 ml-2">{headerContent}</h4>); break;
          default: elements.push(<h5 key={i} className="text-base font-bold text-slate-700 dark:text-slate-300 mt-4 mb-2">{headerContent}</h5>);
        }
        continue;
      }

      // Lists
      if (line.startsWith('- ') || line.startsWith('* ')) {
        elements.push(
          <li key={i} className="ml-6 list-none relative pl-6 mb-2 text-slate-700 dark:text-slate-300">
            <span className="absolute left-0 top-2.5 w-1.5 h-1.5 bg-teal-500 rounded-full"></span>
            {line.replace(/^[-*] /, '').split('**').map((part, idx) => 
               idx % 2 === 1 ? <strong key={idx} className="text-slate-900 dark:text-white font-semibold bg-teal-50 dark:bg-teal-900/20 px-1 rounded"><MathRenderer text={part} /></strong> : <MathRenderer key={idx} text={part} />
            )}
          </li>
        );
        continue;
      }
      
      // Normal Paragraph
      const textWithoutVisual = line.replace(/\[VISUAL:\d+\]/g, '');
      if (textWithoutVisual.trim()) {
         elements.push(
          <p key={i} className="text-slate-700 dark:text-slate-300 leading-relaxed mb-4 text-lg">
             {textWithoutVisual.split('**').map((part, idx) => 
                 idx % 2 === 1 ? <strong key={idx} className="text-slate-900 dark:text-white font-semibold"><MathRenderer text={part} /></strong> : <MathRenderer key={idx} text={part} />
              )}
          </p>
        );
      }
    }

    // Flush remaining table buffer if any
    if (tableBuffer.length > 0) {
      elements.push(flushTable(lines.length)!);
    }

    // Append Orphan Visuals (Visuals defined in JSON but missed in text)
    if (lesson.visuals) {
      const orphans = lesson.visuals.filter(v => !usedVisualIds.has(v.id));
      if (orphans.length > 0) {
        elements.push(
          <div key="orphans-divider" className="my-8 border-t border-slate-100 dark:border-slate-800 pt-8 text-center text-sm text-slate-400 font-semibold uppercase tracking-widest">
            További ábrák
          </div>
        );
        orphans.forEach(visual => {
          elements.push(renderVisual(visual));
        });
      }
    }

    return elements;
  };

  return (
    <>
      <div className="pb-24 animate-fade-in-up">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 p-8 max-w-4xl mx-auto relative overflow-hidden transition-colors duration-300">
          
          <div className="relative z-10 mb-10 border-b border-slate-100 dark:border-slate-800 pb-8">
            <div className="flex flex-col md:flex-row justify-between items-start gap-6">
              <div className="flex-1 space-y-4">
                 <span className="inline-block px-3 py-1 bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 text-xs font-bold uppercase tracking-wider rounded-full">
                   Elmélet
                 </span>
                 <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white leading-tight">
                   <MathRenderer text={lesson.title} />
                 </h1>
                 <div className="text-slate-500 dark:text-slate-400 text-xl leading-relaxed">
                   <MathRenderer text={lesson.summary} />
                 </div>
              </div>
              
              <div className="flex flex-row md:flex-col gap-3 shrink-0">
                <button
                  onClick={onComplete}
                  disabled={isCompleted}
                  className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all transform hover:scale-105 shadow-lg ${
                    isCompleted 
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 cursor-default'
                    : 'bg-teal-600 hover:bg-teal-700 text-white shadow-teal-500/20'
                  }`}
                >
                  {isCompleted ? (
                     <>
                       <CheckCircle className="w-5 h-5" />
                       <span>Megtanulva</span>
                     </>
                  ) : (
                    <>
                      <Check className="w-5 h-5" />
                      <span>Megjelölés késznek</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleRegenerateClick}
                  className={`flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                    confirmRegen 
                      ? 'bg-red-50 dark:bg-red-900/30 border-red-200 text-red-700 dark:text-red-400' 
                      : 'bg-transparent border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                   {confirmRegen ? 'Biztos?' : <><RefreshCw className="w-4 h-4" /> Újragenerálás</>}
                </button>
              </div>
            </div>
          </div>

          <div className="prose prose-lg prose-slate dark:prose-invert max-w-none transition-colors duration-300">
            {renderContent(lesson.content)}
          </div>
          
          {!isCompleted && (
            <div className="mt-16 pt-8 border-t border-slate-100 dark:border-slate-800 flex flex-col items-center text-center space-y-6">
               <p className="text-slate-500 dark:text-slate-400">Végeztél az elmélettel? Jelöld be és folytasd a gyakorlással!</p>
               <button 
                 onClick={onComplete}
                 className="group px-10 py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 font-bold text-lg flex items-center gap-3"
               >
                 Befejezés
                 <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
               </button>
            </div>
          )}
        </div>

        <ChatInterface context={JSON.stringify(lesson)} title={lesson.title} />
      </div>

      {/* Lightbox Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setSelectedImage(null)}
        >
          <button 
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
            onClick={() => setSelectedImage(null)}
          >
            <X className="w-8 h-8" />
          </button>
          <img 
            src={selectedImage} 
            alt="Zoomed diagram" 
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl animate-scale-in"
            onClick={(e) => e.stopPropagation()} 
          />
        </div>
      )}
    </>
  );
};

export default LessonView;
