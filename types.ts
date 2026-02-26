
export type AppStep = 'home' | 'analyzing' | 'results';

export type ReviewDepth = 'basic' | 'detailed' | 'pro';

export interface FeedbackFocus {
  id: string;
  label: string;
  checked: boolean;
}

export interface Highlight {
  id: string;
  text: string;
  category: 'grammar' | 'tone' | 'structure' | 'thesis' | 'analysis' | 'evidence';
  quality: 'good' | 'improvement' | 'critical';
  suggestion: string;
  explanation: string;
}

export interface RubricCriterion {
  criterion: string;
  status: 'met' | 'partially-met' | 'unmet';
  feedback: string;
}

export interface ToneEvaluation {
  dominantTone: string;
  styleDescription: string;
  appropriateness: string;
  appropriatenessStatus: 'good' | 'improvement' | 'critical';
  suggestions: string[];
}

export interface AnalysisResult {
  score: number;
  highlights: Highlight[];
  summary: string;
  socraticQuestions: string[];
  rubricEvaluation?: RubricCriterion[];
  toneEvaluation: ToneEvaluation;
}

export interface AnalysisHistory {
  previousContent: string;
  previousSummary: string;
}

export interface EssayData {
  title: string;
  content: string;
  author: string;
  course: string;
  prompt: string;
  rubric?: string;
  history?: AnalysisHistory;
}
