
import React, { useState, useEffect } from 'react';
import { PracticeProblem } from '../types';
import { Lightbulb, Calculator, Check, RefreshCw, Image as ImageIcon, Loader2, ZoomIn, X, AlertTriangle } from 'lucide-react';
import ChatInterface from './ChatInterface';
import MathRenderer from './MathRenderer';
import SmilesRenderer from './SmilesRenderer';
import * as GeminiService from '../services/geminiService';

interface PracticeViewProps {
  problem: PracticeProblem | null;
  loading: boolean;
  onGenerate: () => void;
  isDarkMode?: boolean;
}

const PracticeView: React.FC<PracticeViewProps> = ({ problem, loading, onGenerate, isDarkMode = false }) => {
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);
  
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  useEffect(() => {
    setShowHint(false);
    setShowSolution(false);
    setConfirmRegen(false);
    setGeneratedImage(null);
    setImageLoading(false);
    setImageError(false);
    setIsZoomed(false);

    // Fetch image if present and of type image_prompt
    if (problem?.visual?.type === 'image_prompt' && problem.visual.content) {
      loadImage();
    }
  }, [problem]);

  const loadImage = () => {
    if (!problem?.visual?.content) return;
    setImageLoading(true);
    setImageError(false);
    GeminiService.generateDiagramImage(problem.visual.content)
      .then(img => {
        if (img) setGeneratedImage(img);
        else setImageError(true);
      })
      .catch(() => setImageError(true))
      .finally(() => setImageLoading(false));
  };

  const handleGenerateClick = () => {
    if (!problem) {
        onGenerate();
        return;
    }

    if (confirmRegen) {
      onGenerate();
      setConfirmRegen(false);
    } else {
      setConfirmRegen(true);
      setTimeout(() => setConfirmRegen(false), 3000);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 space-y-8 animate-fade-in">
        <div className="relative">
            <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-900/30 rounded-full animate-ping absolute inset-0 opacity-75"></div>
            <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center relative z-10 shadow-xl">
                <Calculator className="w-8 h-8 text-white animate-spin-slow" />
            </div>
        </div>
        <p className="text-slate-500 dark:text-slate-400 font-medium">Komplex feladat generálása...</p>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="flex flex-col items-center justify-center h-96 animate-fade-in text-center max-w-lg mx-auto">
        <div className="bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-full mb-6">
           <Calculator className="w-12 h-12 text-indigo-500 dark:text-indigo-400" />
        </div>
        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">Gyakorlati Feladatok</h3>
        <p className="text-slate-500 dark:text-slate-400 mb-8 text-lg">
          Készülj fel az emelt szintű érettségire valósághű számítási és elemző példákkal.
        </p>
        <button 
          onClick={handleGenerateClick}
          className="px-8 py-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 hover:scale-105 transition-all duration-300 font-bold shadow-lg shadow-indigo-500/30 flex items-center gap-2"
        >
          <Calculator className="w-5 h-5" />
          Feladat generálása
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="pb-24 animate-fade-in-up">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg shadow-slate-200/50 dark:shadow-none border border-slate-100 dark:border-slate-800 overflow-hidden transition-colors duration-300">
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-8 py-6 flex justify-between items-center">
              <h3 className="font-bold text-white flex items-center gap-3 text-lg">
                <Calculator className="w-6 h-6 text-indigo-200" />
                Érettségi Szintű Feladat
              </h3>
              <button 
                onClick={handleGenerateClick}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                  confirmRegen 
                    ? 'bg-white text-red-600' 
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {confirmRegen ? 'Biztos?' : <><RefreshCw className="w-3 h-3" /> Új</>}
              </button>
            </div>
            
            <div className="p-10">
              {problem.visual && (
                <div className="mb-6 flex flex-col items-center w-full">
                   <div className="bg-white dark:bg-slate-900/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm w-full overflow-hidden flex justify-center transition-colors duration-300 min-h-[200px] relative group">
                     {problem.visual.type === 'smiles' ? (
                       <SmilesRenderer smiles={problem.visual.content} isDarkMode={isDarkMode} />
                     ) : (
                       <>
                          {imageLoading && (
                              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800 animate-pulse">
                                  <ImageIcon className="w-10 h-10 text-slate-300 dark:text-slate-600 mb-2" />
                                  <span className="text-xs text-slate-400">Ábra generálása... (max 15s)</span>
                              </div>
                          )}
                          
                          {imageError && !imageLoading && (
                             <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-50 dark:bg-red-900/10">
                                <AlertTriangle className="w-8 h-8 text-red-400 mb-2" />
                                <span className="text-xs text-red-500 mb-2">Hiba a generáláskor.</span>
                                <button 
                                  onClick={loadImage}
                                  className="px-3 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-700"
                                >
                                  Próbáld újra
                                </button>
                             </div>
                          )}

                          {!imageLoading && !imageError && generatedImage && (
                              <div className="relative w-full flex justify-center cursor-zoom-in" onClick={() => setIsZoomed(true)}>
                                  <img 
                                      src={generatedImage} 
                                      alt={problem.visual.caption} 
                                      className="max-w-full h-auto rounded-lg shadow-sm"
                                      style={{ maxHeight: '400px' }}
                                  />
                                   <div className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                                      <ZoomIn className="w-4 h-4 text-white" />
                                  </div>
                              </div>
                          )}
                          
                          {!imageLoading && !imageError && !generatedImage && (
                              <div className="flex flex-col items-center justify-center h-48 w-full text-slate-400">
                                  <Loader2 className="w-8 h-8 animate-spin mb-2" />
                                  <span className="text-sm">Ábra betöltése...</span>
                              </div>
                          )}
                       </>
                     )}
                   </div>
                   {problem.visual.caption && (
                     <p className="mt-2 text-sm text-slate-500 italic text-center">{problem.visual.caption}</p>
                   )}
                </div>
              )}
              <div className="text-xl text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                <MathRenderer text={problem.problem} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button 
              onClick={() => setShowHint(!showHint)}
              className={`p-6 rounded-xl border transition-all duration-300 text-left relative overflow-hidden group ${
                showHint 
                  ? 'bg-yellow-50 dark:bg-yellow-900/10 border-yellow-200 dark:border-yellow-900/30' 
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-yellow-400 dark:hover:border-yellow-600'
              }`}
            >
              <div className="flex justify-between items-start mb-4 relative z-10">
                  <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg text-yellow-600 dark:text-yellow-400">
                      <Lightbulb className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Tipp</span>
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-2 relative z-10">
                  {showHint ? "Segítség elrejtése" : "Elakadtál?"}
              </h4>
              <p className="text-slate-500 dark:text-slate-400 text-sm relative z-10">
                  Kérj egy kis útmutatást a megoldáshoz anélkül, hogy lelőnénk a poént.
              </p>
              {showHint && (
                  <div className="mt-6 pt-6 border-t border-yellow-200 dark:border-yellow-900/30 animate-fade-in">
                      <div className="text-yellow-800 dark:text-yellow-200 font-medium italic">
                          <MathRenderer text={`"${problem.hint}"`} />
                      </div>
                  </div>
              )}
            </button>

            <button 
              onClick={() => setShowSolution(!showSolution)}
              className={`p-6 rounded-xl border transition-all duration-300 text-left relative overflow-hidden ${
                showSolution
                  ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-900/30'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-green-400 dark:hover:border-green-600'
              }`}
            >
              <div className="flex justify-between items-start mb-4 relative z-10">
                  <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg text-green-600 dark:text-green-400">
                      <Check className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Megoldás</span>
              </div>
               <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-2 relative z-10">
                  {showSolution ? "Megoldás elrejtése" : "Ellenőrzés"}
              </h4>
               <p className="text-slate-500 dark:text-slate-400 text-sm relative z-10">
                  Nézd meg a végeredményt és a részletes levezetést.
              </p>
            </button>
          </div>

          {showSolution && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-lg animate-fade-in-up transition-colors duration-300">
              <div className="flex items-center gap-3 mb-6">
                  <div className="h-8 w-1 bg-green-500 rounded-full"></div>
                  <h4 className="text-2xl font-bold text-slate-900 dark:text-white">
                      Végeredmény: <span className="text-green-600 dark:text-green-400"><MathRenderer text={problem.solution} /></span>
                  </h4>
              </div>
              
              <div className="space-y-6">
                <h5 className="font-semibold text-slate-500 dark:text-slate-400 uppercase text-xs tracking-widest border-b border-slate-100 dark:border-slate-800 pb-2">Lépésről lépésre</h5>
                {problem.stepByStep.map((step, idx) => (
                  <div key={idx} className="flex gap-5 group">
                    <div className="flex-shrink-0 w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-400 font-bold border border-slate-200 dark:border-slate-700 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/20 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {idx + 1}
                    </div>
                    <div className="pt-2 text-slate-700 dark:text-slate-300 text-lg leading-relaxed">
                      <MathRenderer text={step} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <ChatInterface context={JSON.stringify(problem)} title="Gyakorló feladat segítség" />
      </div>

      {/* Lightbox Modal */}
      {isZoomed && generatedImage && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setIsZoomed(false)}
        >
          <button 
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
            onClick={() => setIsZoomed(false)}
          >
            <X className="w-8 h-8" />
          </button>
          <img 
            src={generatedImage} 
            alt="Zoomed diagram" 
            className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl animate-scale-in"
            onClick={(e) => e.stopPropagation()} 
          />
        </div>
      )}
    </>
  );
};

export default PracticeView;
