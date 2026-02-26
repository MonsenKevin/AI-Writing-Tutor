
import React, { useState, useEffect, useRef } from 'react';
import { EssayData, FeedbackFocus, ReviewDepth } from '../types';
import { parseFile } from '../src/utils/fileParser';
import { motion } from 'motion/react';

interface HomeProps {
  onAnalyze: (essay: EssayData, foci: string[], sensitivity: number) => void;
  isLoading: boolean;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  initialEssay?: EssayData | null;
}

const FEEDBACK_OPTIONS: FeedbackFocus[] = [
  { id: 'grammar', label: 'Grammar & Mechanics', checked: true },
  { id: 'tone', label: 'Tone & Voice', checked: true },
  { id: 'structure', label: 'Structure & Flow', checked: true },
  { id: 'thesis', label: 'Thesis Statement', checked: true },
  { id: 'analysis', label: 'Critical Analysis', checked: true },
  { id: 'evidence', label: 'Use of Evidence', checked: true },
];

const Home: React.FC<HomeProps> = ({ onAnalyze, isLoading, isDarkMode, toggleDarkMode, initialEssay }) => {
  const [essayText, setEssayText] = useState(initialEssay?.content || '');
  const [title, setTitle] = useState(initialEssay?.title || 'Untitled Paper');
  const [prompt, setPrompt] = useState(initialEssay?.prompt || '');
  const [rubric, setRubric] = useState(initialEssay?.rubric || '');
  const [specialRequests, setSpecialRequests] = useState('');
  const [foci, setFoci] = useState<FeedbackFocus[]>(FEEDBACK_OPTIONS);
  const [depth, setDepth] = useState<ReviewDepth>('detailed');
  const [aiStatus, setAiStatus] = useState<'checking' | 'ready' | 'error'>('checking');
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isPromptOpen, setIsPromptOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);

  const execFormatting = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  const toggleHeading = () => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    
    // Check if we are currently inside an H2
    let node = selection.anchorNode;
    let isH2 = false;
    
    while (node && node !== editorRef.current) {
      if (node.nodeName === 'H2') {
        isH2 = true;
        break;
      }
      node = node.parentNode;
    }

    if (isH2) {
      execFormatting('formatBlock', 'p');
    } else {
      execFormatting('formatBlock', 'h2');
    }
  };

  useEffect(() => {
    const checkStatus = () => {
      if (process.env.GEMINI_API_KEY) {
        setAiStatus('ready');
      } else {
        setAiStatus('error');
      }
    };
    checkStatus();
  }, []);

  const toggleFocus = (id: string) => {
    setFoci(prev => prev.map(f => f.id === id ? { ...f, checked: !f.checked } : f));
  };

  useEffect(() => {
    if (editorRef.current && initialEssay) {
      editorRef.current.innerText = initialEssay.content;
    }
  }, [initialEssay]);

  const handleFile = async (file: File) => {
    try {
      const text = await parseFile(file);
      setEssayText(text);
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
      if (editorRef.current) {
        editorRef.current.innerText = text;
      }
    } catch (err) {
      alert("Failed to read file. Please use PDF, Word, or Text.");
    }
  };

  const handleEssayUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleClear = () => {
    setEssayText('');
    setTitle('Untitled Paper');
    if (editorRef.current) {
      editorRef.current.innerHTML = '';
      editorRef.current.innerText = '';
      editorRef.current.blur();
    }
  };

  const handleResetAll = () => {
    setEssayText('');
    setTitle('Untitled Paper');
    setPrompt('');
    setRubric('');
    setSpecialRequests('');
    setDepth('detailed');
    setFoci(FEEDBACK_OPTIONS);
    if (editorRef.current) {
      editorRef.current.innerHTML = '';
      editorRef.current.innerText = '';
      editorRef.current.blur();
    }
  };

  const handlePromptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await parseFile(file);
      setPrompt(text);
    } catch (err) {
      alert("Failed to read prompt file.");
    }
  };

  const handleRubricUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await parseFile(file);
      setRubric(text);
    } catch (err) {
      alert("Failed to read rubric file.");
    }
  };

  const handleSubmit = () => {
    const content = editorRef.current?.innerText || essayText;
    if (!content) {
      alert("Please write something first!");
      return;
    }
    
    const sensitivityMap: Record<ReviewDepth, number> = {
      'basic': 1,
      'detailed': 2,
      'pro': 3
    };

    onAnalyze(
      { 
        content, 
        title: title || "Untitled Paper", 
        author: "Student", 
        course: "Course Work",
        prompt: prompt + (specialRequests ? `\n\nSPECIAL REQUESTS: ${specialRequests}` : ''),
        rubric
      },
      foci.filter(f => f.checked).map(f => f.label),
      sensitivityMap[depth]
    );
  };

  const wordCount = (editorRef.current?.innerText || essayText).trim().split(/\s+/).filter(Boolean).length;
  const charCount = (editorRef.current?.innerText || essayText).length;

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden bg-background-light dark:bg-background-dark relative">
      {/* Mobile Header */}
      <div className="lg:hidden flex items-center justify-between p-4 bg-white dark:bg-surface-dark border-b border-zinc-200 dark:border-zinc-700 z-30">
        <div className="flex items-center gap-2">
          <img alt="ASU Logo" className="h-8 w-auto" src="/ASU.png" />
          <h1 className="text-lg font-bold text-primary">Writing Center</h1>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleClear}
            className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors text-zinc-500 dark:text-zinc-100"
            title="Clear Essay"
          >
            <span className="material-symbols-outlined">delete</span>
          </button>
          <button 
            onClick={handleSubmit}
            disabled={isLoading || !essayText || !prompt}
            className="px-3 py-2 rounded-lg bg-primary text-white disabled:opacity-50 flex items-center gap-2"
            title="Generate Feedback"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <span className="material-symbols-outlined">bolt</span>
            )}
            <span className="hidden md:inline text-xs font-bold uppercase tracking-wider">
              {isLoading ? 'Analyzing...' : 'Generate Feedback'}
            </span>
          </button>
          <button 
            onClick={toggleDarkMode}
            className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors text-zinc-500 dark:text-zinc-100"
          >
            <span className="material-symbols-outlined">{isDarkMode ? 'light_mode' : 'dark_mode'}</span>
          </button>
        </div>
      </div>

      {/* Left Sidebar: Configuration */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-80 bg-white dark:bg-surface-dark border-r border-zinc-200 dark:border-zinc-700 flex flex-col h-full transition-transform duration-300 lg:relative lg:translate-x-0
        ${isConfigOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-5 flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-6">
          <div className="flex flex-col items-start gap-2 mb-4">
            <div className="flex items-center justify-between w-full">
              <img 
                alt="ASU Logo" 
                className="h-12 w-auto" 
                src="/ASU.png" 
              />
              <div className="flex items-center gap-2">
                <button 
                  onClick={toggleDarkMode}
                  className="hidden lg:block p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors text-zinc-500 dark:text-zinc-100"
                  title="Toggle Dark Mode"
                >
                  <span className="material-symbols-outlined">
                    {isDarkMode ? 'light_mode' : 'dark_mode'}
                  </span>
                </button>
                <button 
                  onClick={() => setIsConfigOpen(false)}
                  className="lg:hidden p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors text-zinc-500 dark:text-zinc-100"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
            </div>
            <h1 className="text-xl font-bold text-primary">Writing Center</h1>
          </div>

          {/* Review Depth */}
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-bold text-zinc-700 dark:text-zinc-100 uppercase tracking-wider">Review Depth</h2>
            <div className="flex h-10 bg-zinc-100 dark:bg-zinc-700 rounded-lg p-1 relative">
              <motion.div 
                className="absolute top-1 bottom-1 bg-white dark:bg-zinc-600 rounded-md shadow-sm"
                initial={false}
                animate={{
                  left: depth === 'basic' ? '4px' : depth === 'detailed' ? '33.33%' : '66.66%',
                  width: 'calc(33.33% - 4px)'
                }}
                transition={{ type: "spring", stiffness: 400, damping: 35 }}
              />
              {(['basic', 'detailed', 'pro'] as ReviewDepth[]).map((d) => (
                <label key={d} className="flex-1 flex items-center justify-center cursor-pointer group relative z-10">
                  <input 
                    className="hidden" 
                    name="depth" 
                    type="radio" 
                    value={d} 
                    checked={depth === d}
                    onChange={() => setDepth(d)}
                  />
                  <span className={`text-xs font-medium transition-colors capitalize ${depth === d ? 'text-primary' : 'text-zinc-500 dark:text-zinc-100'}`}>
                    {d}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Feedback Categories */}
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-bold text-zinc-700 dark:text-zinc-100 uppercase tracking-wider">Feedback Categories</h2>
            <div className="space-y-1">
              {foci.map((option) => (
                <div 
                  key={option.id} 
                  onClick={() => toggleFocus(option.id)}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-700 cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-zinc-400 group-hover:text-primary transition-colors">
                      {option.id === 'grammar' ? 'spellcheck' : 
                       option.id === 'tone' ? 'record_voice_over' : 
                       option.id === 'structure' ? 'account_tree' : 
                       option.id === 'thesis' ? 'star' :
                       option.id === 'analysis' ? 'psychology' :
                       'menu_book'}
                    </span>
                    <span className="text-sm font-medium dark:text-zinc-100">{option.label}</span>
                  </div>
                  <div 
                    className={`w-10 h-5 rounded-full relative transition-colors ${option.checked ? 'bg-primary' : 'bg-zinc-200 dark:bg-zinc-600'}`}
                  >
                    <motion.div 
                      className="absolute top-1 left-1 w-3 h-3 bg-white rounded-full shadow-sm"
                      animate={{ x: option.checked ? 20 : 0 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Special Requests */}
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-bold text-zinc-700 dark:text-zinc-100 uppercase tracking-wider">Special Requests</h2>
            <textarea 
              className="w-full text-xs rounded-lg border-zinc-200 focus:border-primary focus:ring-primary dark:bg-zinc-700 dark:border-zinc-600 p-2 min-h-[100px] resize-none dark:text-zinc-100" 
              placeholder="e.g., 'Focus on my transitions'"
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
            ></textarea>
          </section>

          <button 
            onClick={handleResetAll}
            className="mt-8 w-full py-4 text-zinc-400 hover:text-primary text-[10px] font-bold uppercase tracking-[0.2em] transition-colors border-t border-zinc-100 dark:border-zinc-700"
          >
            Reset All Settings & Content
          </button>
        </div>
      </aside>

      {/* Main Content: Writing Workspace */}
      <div className="flex-1 flex flex-col p-4 sm:p-8 overflow-y-auto custom-scrollbar bg-background-light dark:bg-background-dark">
        <div className="max-w-4xl mx-auto w-full flex flex-col gap-6">
          {/* Workspace Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex-1 w-full">
              <input 
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="text-xl sm:text-2xl font-bold text-zinc-800 dark:text-zinc-100 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary focus:border-transparent transition-all w-full"
                placeholder="Enter paper title..."
              />
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <input type="file" id="essay-upload" className="hidden" onChange={handleEssayUpload} accept=".docx,.pdf,.txt" />
              <label htmlFor="essay-upload" className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-primary bg-primary/10 rounded-lg hover:bg-primary/20 transition-all border border-primary/20 cursor-pointer">
                <span className="material-symbols-outlined text-lg">upload_file</span>
                <span className="hidden sm:inline">Upload Doc</span>
                <span className="sm:hidden">Upload</span>
              </label>
              
              {/* Desktop: Clear Button */}
              <button 
                onClick={handleClear}
                className="hidden lg:flex flex-none items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-700 rounded-lg hover:shadow-md transition-all border border-zinc-200 dark:border-zinc-600"
              >
                <span className="material-symbols-outlined text-lg">delete</span>
                <span>Clear</span>
              </button>

              {/* Mobile/Tablet: Assignment Settings Button */}
              <button 
                onClick={() => setIsConfigOpen(true)}
                className="lg:hidden flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-700 rounded-lg hover:shadow-md transition-all border border-zinc-200 dark:border-zinc-600"
              >
                <span className="material-symbols-outlined text-lg">settings</span>
                <span className="hidden sm:inline">Settings</span>
                <span className="sm:hidden">Settings</span>
              </button>

              <button 
                onClick={() => setIsPromptOpen(true)}
                className="lg:hidden flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-700 rounded-lg hover:shadow-md transition-all border border-zinc-200 dark:border-zinc-600"
              >
                <span className="material-symbols-outlined text-lg">description</span>
                Prompt
              </button>
            </div>
          </div>

          {/* Text Editor Area */}
          <div 
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`bg-white dark:bg-surface-dark rounded-xl shadow-xl shadow-zinc-200/50 dark:shadow-none border flex flex-col overflow-hidden min-h-[400px] sm:min-h-[600px] transition-all duration-200 ${isDragging ? 'border-primary ring-4 ring-primary/10 scale-[1.01]' : 'border-zinc-200 dark:border-zinc-700'}`}
          >
            {/* Formatting Bar */}
            <div className="px-2 sm:px-4 py-2 border-b border-zinc-100 dark:border-zinc-700 flex items-center justify-between bg-zinc-50/50 dark:bg-surface-dark overflow-x-auto no-scrollbar">
              <div className="flex gap-1">
                <button 
                  onMouseDown={(e) => { e.preventDefault(); execFormatting('bold'); }}
                  className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors dark:text-zinc-100"
                  title="Bold"
                >
                  <span className="material-symbols-outlined text-xl">format_bold</span>
                </button>
                <button 
                  onMouseDown={(e) => { e.preventDefault(); execFormatting('italic'); }}
                  className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors dark:text-zinc-100"
                  title="Italic"
                >
                  <span className="material-symbols-outlined text-xl">format_italic</span>
                </button>
                <button 
                  onMouseDown={(e) => { e.preventDefault(); execFormatting('insertUnorderedList'); }}
                  className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors dark:text-zinc-100"
                  title="Bullet List"
                >
                  <span className="material-symbols-outlined text-xl">format_list_bulleted</span>
                </button>
                <button 
                  onMouseDown={(e) => { e.preventDefault(); toggleHeading(); }}
                  className="p-1.5 rounded hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors dark:text-zinc-100"
                  title="Header"
                >
                  <span className="material-symbols-outlined text-xl">title</span>
                </button>
              </div>
              <div className="flex items-center gap-4 text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">
                <span>Arial Font</span>
                <span>12pt</span>
              </div>
            </div>
            
            {/* Editable Content */}
            <div className="flex-1 p-4 sm:p-10 focus:outline-none relative">
              {isDragging && (
                <div className="absolute inset-0 z-50 bg-primary/5 backdrop-blur-[2px] border-2 border-dashed border-primary m-4 rounded-xl flex flex-col items-center justify-center text-primary animate-in fade-in zoom-in duration-200">
                  <span className="material-symbols-outlined text-6xl mb-4">upload_file</span>
                  <p className="text-xl font-bold">Drop to upload essay</p>
                  <p className="text-sm opacity-70">PDF, Word, or Text files supported</p>
                </div>
              )}
              {(!essayText && (!editorRef.current || !editorRef.current.innerText)) && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-600 pointer-events-none p-4 sm:p-10 text-center">
                  <span className="material-symbols-outlined text-4xl sm:text-5xl mb-4 opacity-20">history_edu</span>
                  <p className="text-base sm:text-lg font-medium opacity-40">Start typing your essay here...</p>
                </div>
              )}
              <div 
                ref={editorRef}
                className="w-full h-full focus:outline-none leading-relaxed text-zinc-800 dark:text-zinc-100 relative z-10 min-h-[300px] sm:min-h-[400px] editor-content" 
                contentEditable="true"
                onInput={(e) => setEssayText((e.target as HTMLDivElement).innerText.trim())}
              ></div>
            </div>

            {/* Counter Footer */}
            <div className="px-4 sm:px-6 py-3 bg-zinc-50 dark:bg-zinc-700/50 border-t border-zinc-100 dark:border-zinc-700 flex flex-col sm:flex-row items-center justify-between text-[10px] sm:text-xs font-medium text-zinc-500 dark:text-zinc-400 gap-2">
              <div className="flex gap-4">
                <span>{wordCount} Words</span>
                <span>{charCount} Characters</span>
              </div>
              <div className="flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${aiStatus === 'ready' ? 'bg-emerald-500' : aiStatus === 'checking' ? 'bg-amber-500 animate-pulse' : 'bg-rose-500'}`}></span>
                <span>
                  {aiStatus === 'ready' ? 'Gemini AI: Ready' : aiStatus === 'checking' ? 'Connecting to Gemini...' : 'Gemini AI: Offline'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sidebar: Feedback & Tips */}
      <aside className={`
        fixed inset-y-0 right-0 z-40 w-80 sm:w-96 bg-white dark:bg-surface-dark border-l border-zinc-200 dark:border-zinc-700 flex flex-col h-full transition-transform duration-300 lg:relative lg:translate-x-0
        ${isPromptOpen ? 'translate-x-0' : 'translate-x-full'}
      `}>
        <div className="p-6 flex items-center justify-between lg:hidden border-b border-zinc-200 dark:border-zinc-700">
          <h2 className="text-sm font-bold text-primary uppercase tracking-wider">Assignment Details</h2>
          <button onClick={() => setIsPromptOpen(false)} className="p-2 text-zinc-500 dark:text-zinc-100">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar flex-1">
          <section className="flex flex-col gap-3 mb-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 uppercase tracking-wider">
                <span className="material-symbols-outlined text-sm">description</span>
                Assignment Prompt
              </h2>
              <button 
                onClick={() => setPrompt('')}
                className="text-[10px] font-bold text-zinc-400 hover:text-primary transition-colors uppercase tracking-widest"
              >
                Clear
              </button>
            </div>
            <textarea 
              className="w-full text-sm rounded-lg border-zinc-200 focus:border-primary focus:ring-primary dark:bg-zinc-700 dark:border-zinc-600 p-3 min-h-[120px] resize-none dark:text-zinc-100" 
              placeholder="Paste the assignment instructions here to guide the AI feedback..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            ></textarea>
            
            <input type="file" id="prompt-upload" className="hidden" onChange={handlePromptUpload} accept=".docx,.pdf,.txt" />
            <label htmlFor="prompt-upload" className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-primary bg-primary/5 rounded-lg hover:bg-primary/10 transition-all border border-dashed border-primary/30 mt-1 cursor-pointer">
              <span className="material-symbols-outlined text-lg">upload</span>
              {prompt ? 'Update Prompt File' : 'Upload Prompt File'}
            </label>
          </section>

          <section className="flex flex-col gap-3 mb-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-primary flex items-center gap-2 uppercase tracking-wider">
                <span className="material-symbols-outlined text-sm">fact_check</span>
                Rubric
              </h2>
              <button 
                onClick={() => setRubric('')}
                className="text-[10px] font-bold text-zinc-400 hover:text-primary transition-colors uppercase tracking-widest"
              >
                Clear
              </button>
            </div>
            <textarea 
              className="w-full text-sm rounded-lg border-zinc-200 focus:border-primary focus:ring-primary dark:bg-zinc-700 dark:border-zinc-600 p-3 min-h-[120px] resize-none dark:text-zinc-100" 
              placeholder="Paste the grading rubric here (Optional)..."
              value={rubric}
              onChange={(e) => setRubric(e.target.value)}
            ></textarea>
            
            <input type="file" id="rubric-upload" className="hidden" onChange={handleRubricUpload} accept=".docx,.pdf,.txt" />
            <label htmlFor="rubric-upload" className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-primary bg-primary/5 rounded-lg hover:bg-primary/10 transition-all border border-dashed border-primary/30 mt-1 cursor-pointer">
              <span className="material-symbols-outlined text-lg">upload</span>
              {rubric ? 'Update Rubric File' : 'Upload Rubric File'}
            </label>
          </section>

          <button 
            onClick={handleSubmit}
            disabled={isLoading || !essayText || !prompt}
            className={`w-full bg-primary hover:bg-primary/90 text-white font-bold py-3 rounded-lg shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all transform hover:-translate-y-0.5 mb-2 ${isLoading || !essayText || !prompt ? 'opacity-70 cursor-not-allowed' : ''}`}
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            ) : (
              <span className="material-symbols-outlined">bolt</span>
            )}
            {isLoading ? 'Analyzing...' : 'Generate Feedback'}
          </button>

          <div className="bg-white dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-700 relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-8xl text-primary dark:text-asu-gold">school</span>
            </div>
            <h4 className="text-primary dark:text-asu-gold text-sm font-bold mb-1 relative z-10">ASU Writing Center</h4>
            <p className="text-zinc-600 dark:text-zinc-400 text-xs mb-3 relative z-10">Need human feedback? Schedule a session with an ASU Writing Tutor.</p>
            <a 
              href="https://tutoring.asu.edu/writing-centers" 
              target="_blank" 
              rel="noopener noreferrer"
              className="block w-full py-2 bg-white dark:bg-black text-primary text-center text-xs font-bold rounded-lg relative z-10 border-2 border-asu-gold hover:bg-asu-gold/10 transition-colors"
            >
              Book Session
            </a>
          </div>
        </div>
      </aside>

      {/* Overlays for mobile */}
      {(isConfigOpen || isPromptOpen) && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/50 z-30 backdrop-blur-sm"
          onClick={() => { setIsConfigOpen(false); setIsPromptOpen(false); }}
        />
      )}
    </div>
  );
};

export default Home;
