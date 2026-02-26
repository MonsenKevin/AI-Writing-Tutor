
import React, { useState, useEffect, useRef } from 'react';
import Layout from './components/Layout';
import Home from './components/Home';
import AnalysisView from './components/AnalysisView';
import { AppStep, EssayData, AnalysisResult } from './types';
import { analyzeEssay } from './services/geminiService';
import { parseFile } from './src/utils/fileParser';

const WITTY_COMMENTS = [
  "Dusting off the red pen...",
  "Caffeinating the tutor...",
  "Reading between the lines...",
  "Checking if 'the' is used too many times...",
  "Actually reading the syllabus for once...",
  "Comparing your draft to Shakespeare (spoiler: you're doing great)...",
  "Polishing the grammar lens...",
  "Hunting for passive voice ghosts...",
  "Consulting the dictionary for that one fancy word you used...",
  "Organizing a small parade for your conclusion..."
];

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>('home');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [wittyComment, setWittyComment] = useState(WITTY_COMMENTS[0]);
  const [currentEssay, setCurrentEssay] = useState<EssayData | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [lastFoci, setLastFoci] = useState<string[]>([]);
  const [lastSensitivity, setLastSensitivity] = useState<number>(2);
  const analysisIdRef = useRef<number>(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setIsDarkMode(true);
    }
  }, []);

  useEffect(() => {
    let interval: number;
    if (isLoading) {
      setLoadingProgress(0);
      interval = window.setInterval(() => {
        setLoadingProgress(prev => {
          if (prev >= 95) return prev;
          return prev + (Math.random() * 8);
        });
        setWittyComment(WITTY_COMMENTS[Math.floor(Math.random() * WITTY_COMMENTS.length)]);
      }, 800);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleAnalyze = async (essay: EssayData, foci: string[], sensitivity: number) => {
    setIsLoading(true);
    setCurrentEssay(essay);
    setLastFoci(foci);
    setLastSensitivity(sensitivity);
    
    const currentId = ++analysisIdRef.current;
    
    try {
      const results = await analyzeEssay(essay, foci, sensitivity);
      if (currentId !== analysisIdRef.current) return;
      
      setAnalysis(results);
      setStep('results');
    } catch (error: any) {
      if (currentId !== analysisIdRef.current) return;
      console.error("Analysis failed:", error);
      alert("Something went wrong while reading your essay. Let's try that again.");
    } finally {
      if (currentId === analysisIdRef.current) {
        setIsLoading(false);
        setLoadingProgress(0);
      }
    }
  };

  const handleReupload = async (file: File) => {
    if (!currentEssay || !analysis) return;
    
    setIsLoading(true);
    const currentId = ++analysisIdRef.current;
    
    try {
      const newContent = await parseFile(file);
      const updatedEssay: EssayData = {
        ...currentEssay,
        content: newContent,
        history: {
          previousContent: currentEssay.content,
          previousSummary: analysis.summary
        }
      };
      
      // Use the preserved settings from the previous analysis
      const results = await analyzeEssay(updatedEssay, lastFoci, lastSensitivity);
      if (currentId !== analysisIdRef.current) return;
      
      setCurrentEssay(updatedEssay);
      setAnalysis(results);
      setStep('results');
    } catch (error: any) {
      if (currentId !== analysisIdRef.current) return;
      console.error("Re-upload analysis failed:", error);
      alert("Failed to analyze the new version. Please try again.");
    } finally {
      if (currentId === analysisIdRef.current) {
        setIsLoading(false);
        setLoadingProgress(0);
      }
    }
  };

  const handleCancel = () => {
    analysisIdRef.current++;
    setIsLoading(false);
    setLoadingProgress(0);
  };

  const resetToHome = () => {
    setStep('home');
    setAnalysis(null);
  };

  const markAsFinal = () => {
    alert("Great work! Your draft reflection is saved. Good luck with your submission!");
    resetToHome();
  };

  return (
    <Layout 
      isDarkMode={isDarkMode} 
      toggleDarkMode={() => setIsDarkMode(!isDarkMode)}
    >
      {step === 'home' && (
        <Home 
          onAnalyze={handleAnalyze} 
          isLoading={isLoading} 
          isDarkMode={isDarkMode}
          toggleDarkMode={() => setIsDarkMode(!isDarkMode)}
          initialEssay={currentEssay}
        />
      )}
      
      {step === 'results' && currentEssay && analysis && (
        <AnalysisView 
          essay={currentEssay} 
          results={analysis} 
          onMarkFinal={markAsFinal}
          onReset={resetToHome}
          onReupload={handleReupload}
          selectedFoci={lastFoci}
          isDarkMode={isDarkMode}
          toggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        />
      )}

      {isLoading && (
        <div className="fixed inset-0 bg-white/90 dark:bg-background-dark/90 backdrop-blur-md z-[100] flex flex-col items-center justify-center p-8 transition-all animate-in fade-in duration-500">
          <div className="max-w-md w-full text-center">
            <div className="mb-8">
              <div className="text-6xl animate-bounce">✍️</div>
            </div>
            
            <h3 className="text-2xl font-black text-primary mb-2 uppercase tracking-tighter">
              Your Tutor is Reading...
            </h3>
            
            <div className="w-full bg-zinc-200 dark:bg-zinc-800 h-2 rounded-full overflow-hidden mb-6">
              <div 
                className="h-full bg-primary transition-all duration-500 ease-out shadow-[0_0_10px_rgba(140,29,64,0.3)]"
                style={{ width: `${loadingProgress}%` }}
              ></div>
            </div>
            
            <p className="text-zinc-600 dark:text-zinc-400 font-medium italic min-h-[3rem] animate-pulse mb-8">
              "{wittyComment}"
            </p>

            <button
              onClick={handleCancel}
              className="px-6 py-2 rounded-full border border-primary/30 text-primary font-bold text-xs uppercase tracking-widest hover:bg-primary/5 transition-colors"
            >
              Cancel Generation
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default App;
