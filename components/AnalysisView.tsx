
import React, { useState, useMemo, useEffect } from 'react';
import { AnalysisResult, EssayData, Highlight } from '../types';

interface AnalysisViewProps {
  essay: EssayData;
  results: AnalysisResult;
  onMarkFinal: () => void;
  onReset: () => void;
  onReupload: (file: File) => void;
  selectedFoci: string[];
  isDarkMode: boolean;
  toggleDarkMode: () => void;
}

type Tab = 'comments' | 'rubric' | 'tone';

const AnalysisView: React.FC<AnalysisViewProps> = ({ essay, results, onMarkFinal, onReset, onReupload, selectedFoci, isDarkMode, toggleDarkMode }) => {
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('comments');
  const [isReuploadModalOpen, setIsReuploadModalOpen] = useState(false);
  const [visibleCategories, setVisibleCategories] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    selectedFoci.forEach(f => {
      initial[f.toLowerCase()] = true;
    });
    return initial;
  });

  useEffect(() => {
    const initial: Record<string, boolean> = {};
    selectedFoci.forEach(f => {
      initial[f.toLowerCase()] = true;
    });
    setVisibleCategories(initial);
  }, [selectedFoci]);

  const isCategoryVisible = (category: string) => {
    const cat = category.toLowerCase();
    if (visibleCategories[cat]) return true;
    
    // Fallback: check if any of our visible categories are part of this category string
    return Object.entries(visibleCategories).some(([key, isVisible]) => 
      isVisible && (cat.includes(key) || key.includes(cat))
    );
  };

  const CATEGORY_LABELS: Record<string, string> = {
    grammar: 'Grammar',
    tone: 'Tone',
    structure: 'Structure',
    thesis: 'Thesis',
    analysis: 'Analysis',
    evidence: 'Evidence'
  };

  const toggleCategory = (cat: string) => {
    const key = cat.toLowerCase();
    setVisibleCategories(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const renderContent = useMemo(() => {
    let html = essay.content;
    const sortedHighlights = [...results.highlights]
      .filter(h => isCategoryVisible(h.category))
      .sort((a, b) => b.text.length - a.text.length);

    sortedHighlights.forEach(h => {
      const catRaw = h.category.toLowerCase();
      let cat = catRaw.split(' ')[0];
      if (catRaw.includes('analysis')) cat = 'analysis';
      if (catRaw.includes('evidence')) cat = 'evidence';
      
      const catClass = `highlight-cat-${cat}`;
      const qualityClass = `quality-${h.quality}`;
      const activeClass = h.id === activeHighlightId ? 'is-active' : '';
      const replacement = `<span class="quality-underline ${catClass} ${qualityClass} ${activeClass}" data-highlight-id="${h.id}">${h.text}</span>`;
      html = html.split(h.text).join(replacement);
    });

    return html;
  }, [essay.content, results.highlights, visibleCategories, activeHighlightId]);

  const handleHighlightClickInEssay = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    const id = target.getAttribute('data-highlight-id');
    if (id) {
      setActiveHighlightId(id);
      setActiveTab('comments');
      const element = document.getElementById(`suggestion-${id}`);
      element?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleSuggestionCardClick = (id: string) => {
    setActiveHighlightId(id);
    const essayElement = document.querySelector(`[data-highlight-id="${id}"]`);
    if (essayElement) {
      essayElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-background-light dark:bg-background-dark">
      {/* Essay Content Area */}
      <div className="w-full lg:w-7/12 xl:w-2/3 h-full overflow-y-auto custom-scrollbar bg-zinc-100 dark:bg-background-dark p-2 sm:p-4 md:p-6 lg:p-10 relative">
        <div 
          className="max-w-3xl mx-auto bg-white dark:bg-surface-dark shadow-2xl rounded-xl min-h-[600px] lg:min-h-[1000px] p-6 sm:p-10 md:p-16 lg:p-20 border border-zinc-200 dark:border-zinc-700 transition-colors"
          onClick={handleHighlightClickInEssay}
        >
          <div className="mb-8 lg:mb-12 text-center border-b-2 border-primary/10 pb-6 lg:pb-10">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-zinc-900 dark:text-zinc-100 mb-3">{essay.title}</h1>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 italic">
              {essay.author} • {essay.course} • Reviewed on {new Date().toLocaleDateString()}
            </p>
          </div>
          
          <div 
            className="essay-content text-lg lg:text-xl leading-[1.8] text-zinc-800 dark:text-zinc-100 space-y-6"
            dangerouslySetInnerHTML={{ __html: renderContent.split('\n').map(p => p.trim() ? `<p>${p}</p>` : '').join('') }}
          />
        </div>
      </div>

      {/* Sidebar Feedback Area */}
      <div className="w-full lg:w-5/12 xl:w-1/3 h-full bg-white dark:bg-surface-dark border-l border-zinc-200 dark:border-zinc-700 flex flex-col overflow-hidden shadow-2xl z-10 transition-colors">
        {/* Analysis Header & Tabs */}
        <div className="bg-zinc-50 dark:bg-surface-dark border-b border-zinc-200 dark:border-zinc-700">
          <div className="p-4 sm:p-6 flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-bold uppercase tracking-wider text-primary flex items-center gap-2">
              <span className="material-symbols-outlined text-xl">lightbulb</span>
              Tutor Review
            </h3>
            <div className="flex items-center gap-2 sm:gap-3">
              <button 
                onClick={toggleDarkMode}
                className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors text-zinc-500 dark:text-zinc-100"
                title="Toggle Dark Mode"
              >
                <span className="material-symbols-outlined">
                  {isDarkMode ? 'light_mode' : 'dark_mode'}
                </span>
              </button>
              <div className="px-2 sm:px-3 py-1 rounded bg-primary text-white text-[8px] sm:text-[10px] font-bold uppercase tracking-widest">Active Review</div>
            </div>
          </div>
          
          <div className="flex px-4 gap-2 sm:gap-4 overflow-x-auto no-scrollbar">
            <button 
              onClick={() => setActiveTab('comments')}
              className={`pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap px-2
                ${activeTab === 'comments' ? 'border-primary text-primary' : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'}`}
            >
              Tips
            </button>
            <button 
              onClick={() => setActiveTab('rubric')}
              className={`pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap px-2
                ${activeTab === 'rubric' ? 'border-primary text-primary' : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'}`}
            >
              Rubric Check
            </button>
            <button 
              onClick={() => setActiveTab('tone')}
              className={`pb-3 text-xs sm:text-sm font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap px-2
                ${activeTab === 'tone' ? 'border-primary text-primary' : 'border-transparent text-zinc-400 dark:text-zinc-500 hover:text-zinc-600'}`}
            >
              Voice & Tone
            </button>
          </div>

          {/* Category Visibility Filters - Moved here to be always visible */}
          {activeTab === 'comments' && (
            <div className="px-4 sm:px-6 pb-4 pt-4 border-t border-zinc-100 dark:border-zinc-700/50">
              <div className="flex flex-wrap gap-2">
                {Object.entries(visibleCategories).map(([cat, isVisible]) => (
                  <button
                    key={cat}
                    onClick={() => toggleCategory(cat)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[9px] font-bold uppercase transition-all border
                      ${isVisible 
                        ? `highlight-cat-${cat.toLowerCase()} border-zinc-200 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200 shadow-sm` 
                        : 'bg-transparent border-zinc-100 dark:border-zinc-700 text-zinc-400 opacity-60'}`}
                  >
                    <span className="material-symbols-outlined text-[12px]">
                      {isVisible ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    {CATEGORY_LABELS[cat.toLowerCase()] || cat}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex-grow overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-6 sm:space-y-8">
          {activeTab === 'comments' && (
            <>
              {/* Score Summary */}
              <div className="bg-zinc-50 dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 rounded-2xl p-4 sm:p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16"></div>
                <div className="relative z-10 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Review Score</p>
                    <h2 className="text-4xl sm:text-5xl font-bold text-zinc-900 dark:text-zinc-100">{results.score}%</h2>
                  </div>
                </div>
                <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400 italic leading-relaxed">"{results.summary}"</p>
              </div>

              {/* Tutor Questions Section */}
              <div className="bg-primary/5 p-4 sm:p-5 rounded-2xl border-l-4 border-primary">
                <h4 className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-primary mb-3 flex items-center gap-2">
                  <span className="material-symbols-outlined text-lg">question_answer</span>
                  Tutor Questions
                </h4>
                <div className="space-y-3 sm:space-y-4">
                  {results.socraticQuestions.map((q, idx) => (
                    <div key={idx} className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 italic flex gap-3">
                      <span className="text-primary font-bold">•</span>
                      <p>{q}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Suggestions */}
              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-6">Ways to Improve ({results.highlights.filter(h => isCategoryVisible(h.category)).length})</h4>
                <div className="space-y-4">
                  {results.highlights.filter(h => isCategoryVisible(h.category)).length === 0 ? (
                    <div className="p-8 text-center bg-zinc-50 dark:bg-zinc-800/20 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-700">
                      <span className="material-symbols-outlined text-4xl text-zinc-300 mb-2">search_off</span>
                      <p className="text-zinc-500 dark:text-zinc-400 text-sm">No feedback found for the selected categories.</p>
                      <button 
                        onClick={() => {
                          const allVisible: Record<string, boolean> = {};
                          Object.keys(visibleCategories).forEach(k => allVisible[k] = true);
                          setVisibleCategories(allVisible);
                        }}
                        className="mt-4 text-xs font-bold text-primary uppercase tracking-widest hover:underline"
                      >
                        Reset Filters
                      </button>
                    </div>
                  ) : (
                    results.highlights.filter(h => isCategoryVisible(h.category)).map((h) => (
                      <div 
                        id={`suggestion-${h.id}`}
                        key={h.id} 
                        onClick={() => handleSuggestionCardClick(h.id)}
                        className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden
                          ${activeHighlightId === h.id 
                            ? h.quality === 'good'
                              ? 'bg-emerald-50 dark:bg-emerald-900/40 border-emerald-500 shadow-lg scale-[1.02] z-10'
                              : h.quality === 'improvement'
                              ? 'bg-amber-50 dark:bg-amber-900/40 border-amber-500 shadow-lg scale-[1.02] z-10'
                              : 'bg-rose-50 dark:bg-rose-900/40 border-rose-500 shadow-lg scale-[1.02] z-10'
                            : h.quality === 'good'
                              ? 'bg-emerald-50/30 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-900/30 hover:border-emerald-300'
                              : h.quality === 'improvement'
                              ? 'bg-amber-50/30 dark:bg-amber-900/10 border-amber-100 dark:border-amber-900/30 hover:border-amber-300'
                              : 'bg-rose-50/30 dark:bg-rose-900/10 border-rose-100 dark:border-rose-900/30 hover:border-rose-300'
                          }`}
                      >
                        <div className={`absolute top-0 left-0 w-1 h-full ${
                          h.quality === 'good' ? 'bg-emerald-500' : 
                          h.quality === 'improvement' ? 'bg-amber-500' : 'bg-rose-500'
                        }`} />
                        <div className="flex justify-between items-start mb-3">
                          <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded ${
                            h.quality === 'good' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' : 
                            h.quality === 'improvement' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300' : 
                            'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                          }`}>
                            {h.category}
                          </span>
                          <span className={`material-symbols-outlined text-lg sm:text-xl ${activeHighlightId === h.id ? (h.quality === 'good' ? 'text-emerald-600' : h.quality === 'improvement' ? 'text-amber-600' : 'text-rose-600') : h.quality === 'critical' ? 'text-primary' : h.quality === 'improvement' ? 'text-asu-gold' : 'text-emerald-500'}`}>
                            {h.quality === 'critical' ? 'error' : h.quality === 'improvement' ? 'warning' : 'check_circle'}
                          </span>
                        </div>
                        <div>
                          <p className={`text-xs sm:text-sm font-medium mb-3 italic ${activeHighlightId === h.id ? 'text-zinc-900 dark:text-zinc-100' : 'text-zinc-800 dark:text-zinc-200'}`}>"{h.text}"</p>
                          <p className={`text-xs sm:text-sm leading-relaxed ${activeHighlightId === h.id ? 'text-zinc-700 dark:text-zinc-300' : 'text-zinc-600 dark:text-zinc-400'}`}>
                            {h.explanation}
                          </p>
                          <div className={`mt-4 p-3 rounded-lg text-[10px] sm:text-xs font-bold ${activeHighlightId === h.id ? 'bg-white/50 dark:bg-black/20 border border-black/5' : 'bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-700'}`}>
                            Try this: <span className={activeHighlightId === h.id ? (h.quality === 'good' ? 'text-emerald-700' : h.quality === 'improvement' ? 'text-amber-700' : 'text-rose-700') : 'text-primary'}>{h.suggestion}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'rubric' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400">Rubric Checklist</h4>
              {results.rubricEvaluation && results.rubricEvaluation.length > 0 ? (
                results.rubricEvaluation.map((r, idx) => (
                  <div 
                    key={idx} 
                    className={`p-4 sm:p-6 rounded-2xl border shadow-sm transition-all
                      ${r.status === 'met' 
                        ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800' 
                        : r.status === 'partially-met'
                        ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
                        : 'bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800'}`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 gap-2">
                      <span className={`text-xs sm:text-sm font-bold ${r.status === 'met' ? 'text-emerald-900 dark:text-emerald-100' : r.status === 'partially-met' ? 'text-amber-900 dark:text-amber-100' : 'text-rose-900 dark:text-rose-100'}`}>
                        {r.criterion}
                      </span>
                      <span className={`self-start sm:self-auto text-[8px] sm:text-[10px] font-bold uppercase px-2 py-1 rounded-full border
                        ${r.status === 'met' ? 'bg-emerald-100 dark:bg-emerald-800 text-emerald-700 dark:text-emerald-200 border-emerald-200 dark:border-emerald-700' : 
                          r.status === 'partially-met' ? 'bg-amber-100 dark:bg-amber-800 text-amber-700 dark:text-amber-200 border-amber-200 dark:border-amber-700' : 
                          'bg-rose-100 dark:bg-rose-800 text-rose-700 dark:text-rose-200 border-rose-200 dark:border-rose-700'}`}>
                        {r.status.replace('-', ' ')}
                      </span>
                    </div>
                    <p className={`text-xs sm:text-sm leading-relaxed border-l-2 pl-4 ${r.status === 'met' ? 'text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' : r.status === 'partially-met' ? 'text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800' : 'text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'}`}>
                      {r.feedback}
                    </p>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 opacity-50">
                  <span className="material-symbols-outlined text-4xl mb-2">assignment_late</span>
                  <p className="text-sm dark:text-zinc-400">No rubric found to check against.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'tone' && (
            <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300">
              <div className="bg-gradient-to-br from-primary to-red-900 p-6 sm:p-8 rounded-3xl text-white shadow-xl relative overflow-hidden">
                <div className="absolute bottom-0 right-0 w-32 h-32 bg-white/10 rounded-full -mb-16 -mr-16"></div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-70 mb-2">Primary Voice</p>
                <h3 className="text-2xl sm:text-3xl font-bold italic">{results.toneEvaluation.dominantTone}</h3>
                <div className="mt-6 space-y-2">
                  <p className="text-xs sm:text-sm font-bold opacity-90">Style:</p>
                  <p className="text-xs sm:text-sm opacity-80 leading-relaxed">{results.toneEvaluation.styleDescription}</p>
                </div>
              </div>

              <div className={`p-4 sm:p-6 rounded-2xl border transition-all
                ${results.toneEvaluation.appropriatenessStatus === 'good' 
                  ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800' 
                  : results.toneEvaluation.appropriatenessStatus === 'improvement'
                  ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800'
                  : 'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-800'}`}>
                <h4 className={`text-[10px] font-bold uppercase tracking-[0.2em] mb-3 
                  ${results.toneEvaluation.appropriatenessStatus === 'good' ? 'text-emerald-500' : results.toneEvaluation.appropriatenessStatus === 'improvement' ? 'text-amber-500' : 'text-rose-500'}`}>
                  Is this right for your assignment?
                </h4>
                <p className={`text-xs sm:text-sm font-medium 
                  ${results.toneEvaluation.appropriatenessStatus === 'good' ? 'text-emerald-900 dark:text-emerald-100' : results.toneEvaluation.appropriatenessStatus === 'improvement' ? 'text-amber-900 dark:text-amber-100' : 'text-rose-900 dark:text-rose-100'}`}>
                  {results.toneEvaluation.appropriateness}
                </p>
              </div>

              <div>
                <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-400 mb-4">Style Tips</h4>
                <div className="space-y-3">
                  {results.toneEvaluation.suggestions.map((s, idx) => (
                    <div key={idx} className="flex gap-3 sm:gap-4 items-start bg-white dark:bg-black p-3 sm:p-4 rounded-xl border border-zinc-100 dark:border-zinc-700">
                      <span className="material-symbols-outlined text-asu-gold text-lg sm:text-xl">auto_awesome</span>
                      <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{s}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="p-4 sm:p-6 border-t border-zinc-200 dark:border-zinc-700 bg-white dark:bg-surface-dark z-20">
          <div className="flex gap-3">
            <button 
              onClick={() => setIsReuploadModalOpen(true)}
              className="flex-1 border-2 border-zinc-200 dark:border-zinc-600 text-zinc-600 dark:text-zinc-400 py-3 sm:py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-zinc-50 dark:hover:bg-zinc-700 transition text-[10px] sm:text-xs flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-sm">upload_file</span>
              Continue Writing
            </button>
            <button 
              onClick={onMarkFinal}
              className="flex-1 bg-primary text-white py-3 sm:py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-red-900 transition shadow-lg text-[10px] sm:text-xs flex items-center justify-center gap-2"
            >
              Done for Now
            </button>
          </div>
        </div>
      </div>

      {/* Re-upload Modal */}
      {isReuploadModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-surface-dark rounded-3xl shadow-2xl max-w-md w-full p-8 border border-zinc-200 dark:border-zinc-700 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">Upload Improved Version</h3>
              <button 
                onClick={() => setIsReuploadModalOpen(false)}
                className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-700 rounded-full transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <p className="text-zinc-600 dark:text-zinc-400 text-sm mb-8 leading-relaxed">
              Ready to show your improvements? Upload your revised essay and the AI tutor will compare it with your previous draft to see how you've grown!
            </p>
            
            <div className="space-y-4">
              <input 
                type="file" 
                id="reupload-input" 
                className="hidden" 
                accept=".docx,.pdf,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onReupload(file);
                    setIsReuploadModalOpen(false);
                  }
                }}
              />
              <label 
                htmlFor="reupload-input"
                className="flex flex-col items-center justify-center gap-4 p-10 border-2 border-dashed border-zinc-200 dark:border-zinc-600 rounded-2xl hover:border-primary hover:bg-primary/5 transition-all cursor-pointer group"
              >
                <span className="material-symbols-outlined text-5xl text-zinc-300 group-hover:text-primary transition-colors">cloud_upload</span>
                <div className="text-center">
                  <p className="font-bold text-zinc-700 dark:text-zinc-200">Click to select file</p>
                  <p className="text-xs text-zinc-400 mt-1">DOCX, PDF, or TXT</p>
                </div>
              </label>
              
              <button 
                onClick={onReset}
                className="w-full py-3 text-zinc-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-widest hover:text-primary transition-colors"
              >
                Or just go back to editor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisView;
