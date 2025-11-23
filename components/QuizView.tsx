
import React, { useState } from 'react';
import { QuizQuestion } from '../types';
import { CheckCircle2, XCircle, RefreshCw, Trophy, AlertTriangle } from 'lucide-react';
import MathRenderer from './MathRenderer';

interface QuizViewProps {
  questions: QuizQuestion[] | null;
  loading: boolean;
  onRetry: () => void;
  onComplete: (score: number) => void;
}

const QuizView: React.FC<QuizViewProps> = ({ questions, loading, onRetry, onComplete }) => {
  const [answers, setAnswers] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);

  const handleRegenerateClick = () => {
    if (confirmRegen) {
      setAnswers([]);
      setSubmitted(false);
      onRetry();
      setConfirmRegen(false);
    } else {
      setConfirmRegen(true);
      setTimeout(() => setConfirmRegen(false), 3000); // Reset after 3 seconds
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 dark:text-slate-400">Emelt szintű tesztkérdések összeállítása...</p>
      </div>
    );
  }

  if (!questions || questions.length === 0) {
    return (
      <div className="text-center py-12">
        <button 
          onClick={onRetry}
          className="px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition font-medium shadow-md"
        >
          Teszt indítása
        </button>
      </div>
    );
  }

  const handleSelect = (qIndex: number, optionIndex: number) => {
    if (submitted) return;
    const newAnswers = [...answers];
    newAnswers[qIndex] = optionIndex;
    setAnswers(newAnswers);
  };

  const handleSubmit = () => {
    if (answers.length < questions.length) {
      alert("Kérlek válaszolj minden kérdésre!");
      return;
    }
    setSubmitted(true);
    const score = questions.reduce((acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0), 0);
    onComplete(score);
  };

  const resetQuiz = () => {
    setAnswers([]);
    setSubmitted(false);
    onRetry();
  };

  const score = questions.reduce((acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0), 0);

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      {/* Header with Regenerate logic */}
      <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Tesztkérdések</h2>
          <button
            onClick={handleRegenerateClick}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all border ${
              confirmRegen 
                ? 'bg-red-50 dark:bg-red-900/30 border-red-200 text-red-700 dark:text-red-400' 
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
             {confirmRegen ? (
               <>
                <AlertTriangle className="w-4 h-4" />
                <span>Biztos?</span>
               </>
             ) : (
               <>
                <RefreshCw className="w-4 h-4" />
                <span>Új kérdéssor</span>
               </>
             )}
          </button>
      </div>

      {submitted && (
        <div className="bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-xl p-6 flex items-center justify-between animate-in fade-in slide-in-from-top-4">
          <div>
            <h2 className="text-2xl font-bold text-teal-900 dark:text-teal-300 flex items-center gap-2">
              <Trophy className="w-6 h-6 text-yellow-500" />
              Eredmény: {score} / {questions.length}
            </h2>
            <p className="text-teal-700 dark:text-teal-400 mt-1">
              {score === questions.length ? "Tökéletes! Kiváló munka." : "Gyakorolj még, és sikerülni fog!"}
            </p>
          </div>
          <button 
            onClick={resetQuiz}
            className="flex items-center gap-2 text-teal-700 dark:text-teal-300 font-semibold hover:text-teal-900 dark:hover:text-teal-100"
          >
            <RefreshCw className="w-5 h-5" /> Új teszt
          </button>
        </div>
      )}

      {questions.map((q, qIdx) => (
        <div key={qIdx} className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 transition-colors">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            {qIdx + 1}. <MathRenderer text={q.question} />
          </h3>
          <div className="space-y-3">
            {q.options.map((opt, optIdx) => {
              const isSelected = answers[qIdx] === optIdx;
              const isCorrect = q.correctIndex === optIdx;
              const showResult = submitted;

              let btnClass = "w-full text-left p-4 rounded-lg border transition-all duration-200 flex justify-between items-center ";
              
              if (showResult) {
                if (isCorrect) btnClass += "bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-900 dark:text-green-300 ring-1 ring-green-300 dark:ring-green-700 ";
                else if (isSelected && !isCorrect) btnClass += "bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-900 dark:text-red-300 ";
                else btnClass += "bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500 opacity-60 ";
              } else {
                if (isSelected) btnClass += "bg-teal-50 dark:bg-teal-900/30 border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-200 ring-1 ring-teal-400 dark:ring-teal-700 shadow-sm ";
                else btnClass += "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 ";
              }

              return (
                <button 
                  key={optIdx} 
                  onClick={() => handleSelect(qIdx, optIdx)}
                  disabled={submitted}
                  className={btnClass}
                >
                  <span><MathRenderer text={opt} /></span>
                  {showResult && isCorrect && <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />}
                  {showResult && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />}
                </button>
              );
            })}
          </div>
          {submitted && (
            <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-300 text-sm border-l-4 border-teal-500">
              <span className="font-semibold block mb-1 text-slate-900 dark:text-white">Magyarázat:</span>
              <MathRenderer text={q.explanation} />
            </div>
          )}
        </div>
      ))}

      {!submitted && (
        <div className="flex justify-end pt-4">
          <button
            onClick={handleSubmit}
            className="px-8 py-3 bg-teal-600 text-white rounded-lg shadow-md hover:bg-teal-700 hover:shadow-lg transition font-semibold"
          >
            Válaszok ellenőrzése
          </button>
        </div>
      )}
    </div>
  );
};

export default QuizView;
