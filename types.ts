
export enum Difficulty {
  Beginner = 'Alapfok (Általános iskola)',
  Intermediate = 'Középfok (Középszintű érettségi)',
  Advanced = 'Felsőfok (Emelt szintű érettségi)',
}

export interface SubTopic {
  id: string;
  title: string;
}

export interface Topic {
  id: string;
  title: string;
  subTopics: SubTopic[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonVisual {
  id: string; 
  type: 'smiles' | 'image_prompt' | 'generated_image';
  content: string; // SMILES string OR Image Prompt OR Base64 Image
  caption: string;
}

export interface LessonContent {
  title: string;
  content: string; // Markdown formatted string with [VISUAL:n] placeholders
  summary: string;
  visuals: LessonVisual[];
}

export interface PracticeProblem {
  problem: string;
  hint: string;
  solution: string;
  stepByStep: string[];
  visual?: LessonVisual; 
}

export type TabType = 'theory' | 'practice' | 'quiz';

export interface LoadingState {
  isLoading: boolean;
  message: string;
}

export interface UserProgress {
  completedLessons: string[]; // List of SubTopic IDs
  quizScores: Record<string, number>; // SubTopic ID -> Best Score (0-5)
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
