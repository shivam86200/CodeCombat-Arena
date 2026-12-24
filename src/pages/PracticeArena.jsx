import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Play, Send, CheckCircle2, XCircle, AlertCircle, Clock,
  ChevronLeft, ChevronRight, Maximize2, Minimize2, Bookmark,
  BookmarkCheck, Lightbulb, FileText, Terminal, Code2, RotateCcw,
  Sparkles, Check, Loader2, Trophy, Award, BookOpen, Copy,
  GripHorizontal, SlidersHorizontal, ChevronDown, Plus, RefreshCw
} from 'lucide-react';
import Button from '../components/Button';
import {
  getPracticeSession,
  runPracticeCode,
  submitPracticeCode,
  completePracticeSession,
  abandonPracticeSession
} from '../services/practiceService';
import { toggleBookmark, saveNote, getProblem } from '../services/problemService';
import { useAuth } from '../context/AuthContext';

const diffColor = {
  Easy: 'text-green-400 bg-green-500/10 border-green-500/30',
  Medium: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
  Hard: 'text-red-400 bg-red-500/10 border-red-500/30',
};

const formatInput = (input) => {
  if (input === null || input === undefined) return '';
  if (typeof input === 'string') return input;
  if (typeof input === 'number' || typeof input === 'boolean') return String(input);
  if (Array.isArray(input)) return JSON.stringify(input);
  if (typeof input === 'object') {
    return Object.entries(input)
      .map(([k, v]) => `${k} = ${typeof v === 'string' ? `"${v}"` : JSON.stringify(v)}`)
      .join(', ');
  }
  return JSON.stringify(input);
};

const formatOutput = (val) => {
  if (val === undefined || val === null) return 'null';
  if (typeof val === 'string') return `"${val}"`;
  return JSON.stringify(val);
};

const PracticeArena = () => {
  const { id: sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Active question index within session
  const [activeIdx, setActiveIdx] = useState(0);

  // Per-problem code and language state
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');

  // Panels
  const [activeLeftTab, setActiveLeftTab] = useState('description'); // 'description', 'hints', 'notes'
  const [activeRightTab, setActiveRightTab] = useState('testcase'); // 'testcase', 'custom', 'result'
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);

  // Hints
  const [revealedHints, setRevealedHints] = useState({});

  // Notes
  const [noteText, setNoteText] = useState('');
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSavedMsg, setNoteSavedMsg] = useState(false);

  // Bookmark
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Fullscreen state
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Runner state
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);

  // Custom Test Case State
  const [customInput, setCustomInput] = useState('');

  // Copy Feedback state
  const [copyFeedback, setCopyFeedback] = useState({});

  // Resizable Test Panel state (stored in localStorage)
  const [panelHeightPercent, setPanelHeightPercent] = useState(() => {
    const saved = localStorage.getItem('dsa_test_panel_height');
    return saved ? Math.min(80, Math.max(15, parseInt(saved))) : 38;
  });
  const [isDragging, setIsDragging] = useState(false);
  const editorAreaRef = useRef(null);

  // Collapsible Test Cases in Result
  const [expandedCases, setExpandedCases] = useState({});

  // Timer
  const [elapsed, setElapsed] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(null);

  const activeProblem = session?.questionIds?.[activeIdx] || null;

  // Copy to clipboard helper
  const handleCopy = (text, key) => {
    if (!text) return;
    const cleanText = typeof text === 'object' ? JSON.stringify(text, null, 2) : String(text);
    navigator.clipboard.writeText(cleanText).catch(() => {});
    setCopyFeedback(prev => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setCopyFeedback(prev => ({ ...prev, [key]: false }));
    }, 2000);
  };

  // Drag to resize handler
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging || !editorAreaRef.current) return;
      const rect = editorAreaRef.current.getBoundingClientRect();
      const newHeightPx = rect.bottom - e.clientY;
      const newPercent = Math.min(80, Math.max(15, (newHeightPx / rect.height) * 100));
      setPanelHeightPercent(newPercent);
      localStorage.setItem('dsa_test_panel_height', Math.round(newPercent).toString());
    };

    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false);
        document.body.style.cursor = 'default';
        document.body.style.userSelect = 'auto';
      }
    };

    if (isDragging) {
      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  // Fetch session
  const fetchSession = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getPracticeSession(sessionId);
      const s = res.data.data.session;
      setSession(s);

      // Load timer
      if (s.timeLimit && s.timeLimit > 0) {
        const totalSeconds = s.timeLimit * 60;
        const passedSeconds = Math.floor((Date.now() - new Date(s.startedAt).getTime()) / 1000);
        setTimeRemaining(Math.max(0, totalSeconds - passedSeconds));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load practice session.');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  // Load problem code, note, bookmark when active problem changes
  useEffect(() => {
    if (!activeProblem) return;

    // Load code
    const existingSol = session?.solutions?.find(
      s => String(s.problemId) === String(activeProblem._id)
    );

    if (existingSol && existingSol.code) {
      setCode(existingSol.code);
      setLanguage(existingSol.language || 'javascript');
    } else {
      const defaultStarter = activeProblem.starterCode?.[language] ||
        (language === 'javascript' ? 'function solution(input) {\n  // Write your code here\n}' : '// Write your code here');
      setCode(defaultStarter);
    }

    // Default custom input
    if (activeProblem.testCases?.[0]?.input) {
      setCustomInput(JSON.stringify(activeProblem.testCases[0].input, null, 2));
    }

    // Load problem meta (notes & bookmark)
    const loadProbMeta = async () => {
      try {
        const res = await getProblem(activeProblem._id);
        const p = res.data.data.problem;
        setIsBookmarked(p.isBookmarked || false);
        setNoteText(p.userNote || '');
      } catch (e) {}
    };
    loadProbMeta();

    // Reset test runner tab
    setRunResult(null);
    setSubmitResult(null);
    setSelectedCaseIdx(0);
    setExpandedCases({});
  }, [activeProblem, activeIdx]);

  // Timer interval
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(e => e + 1);
      setTimeRemaining(tr => (tr !== null && tr > 0 ? tr - 1 : tr));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fullscreen toggle handler
  const toggleFullscreenMode = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Language switch handler
  const handleLanguageChange = (newLang) => {
    setLanguage(newLang);
    const starter = activeProblem?.starterCode?.[newLang] || '// Write your solution here';
    setCode(starter);
  };

  // Reset code handler
  const handleResetCode = () => {
    const starter = activeProblem?.starterCode?.[language] || '// Write your solution here';
    setCode(starter);
  };

  // Run Code
  const handleRunCode = async (customCases = null) => {
    if (!code.trim() || running) return;
    setRunning(true);
    setActiveRightTab('result');
    try {
      const res = await runPracticeCode(sessionId, {
        problemId: activeProblem._id,
        code,
        language,
        customTestCases: customCases || undefined
      });
      setRunResult(res.data.data);
    } catch (err) {
      setRunResult({
        status: 'Runtime Error',
        error: err.response?.data?.message || 'Execution failed',
        results: [],
        passed: 0,
        total: 0,
      });
    } finally {
      setRunning(false);
    }
  };

  // Run Custom Test
  const handleRunCustomTest = () => {
    let parsed = null;
    try {
      parsed = JSON.parse(customInput);
    } catch (e) {
      parsed = customInput;
    }
    const customTc = [{ id: 'Custom', input: parsed, expected: null }];
    handleRunCode(customTc);
  };

  // Submit Code
  const handleSubmitCode = async () => {
    if (!code.trim() || submitting) return;
    setSubmitting(true);
    setActiveRightTab('result');
    try {
      const res = await submitPracticeCode(sessionId, {
        problemId: activeProblem._id,
        code,
        language,
        elapsedSeconds: elapsed,
      });
      const data = res.data.data;
      setSubmitResult(data.judgeResult);

      // Update local session status
      setSession(prev => {
        if (!prev) return prev;
        const newSolutions = prev.solutions.map(s => {
          if (String(s.problemId) === String(activeProblem._id)) {
            return {
              ...s,
              status: data.judgeResult.status === 'Accepted' ? 'passed' : 'failed',
              code,
              language,
              score: data.judgeResult.score,
            };
          }
          return s;
        });
        return {
          ...prev,
          solutions: newSolutions,
          solvedCount: data.sessionProgress.solvedCount,
          accuracy: data.sessionProgress.accuracy,
        };
      });
    } catch (err) {
      setSubmitResult({
        status: 'Error',
        error: err.response?.data?.message || 'Submission failed',
        results: [],
        passed: 0,
        total: 0,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle Bookmark
  const handleToggleBookmark = async () => {
    if (!activeProblem) return;
    try {
      const nextState = !isBookmarked;
      setIsBookmarked(nextState);
      await toggleBookmark(activeProblem._id);
    } catch (e) {
      setIsBookmarked(!isBookmarked);
    }
  };

  // Save Note
  const handleSaveNote = async () => {
    if (!activeProblem) return;
    setNoteSaving(true);
    try {
      await saveNote(activeProblem._id, noteText);
      setNoteSavedMsg(true);
      setTimeout(() => setNoteSavedMsg(false), 2500);
    } catch (e) {
    } finally {
      setNoteSaving(false);
    }
  };

  // Complete Session
  const handleCompleteSession = async () => {
    try {
      await completePracticeSession(sessionId, { elapsedSeconds: elapsed });
      navigate(`/practice/results/${sessionId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete session.');
    }
  };

  // Abandon Session
  const handleAbandonSession = async () => {
    if (!window.confirm('Are you sure you want to abandon this practice session?')) return;
    try {
      await abandonPracticeSession(sessionId);
      navigate('/practice');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to abandon session.');
    }
  };

  if (loading) {
    return (
      <div className="h-screen bg-[#0d0d0d] flex flex-col items-center justify-center gap-3 text-slate-400">
        <Loader2 className="h-8 w-8 text-primary-500 animate-spin" />
        <p className="text-sm font-medium">Preparing Coding Arena...</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="h-screen bg-[#0d0d0d] flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full p-6 rounded-2xl bg-[#141414] border border-red-500/20 text-center space-y-4">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto" />
          <h3 className="text-lg font-bold text-white">Arena Error</h3>
          <p className="text-sm text-slate-400">{error || 'Session not available.'}</p>
          <Button onClick={() => navigate('/practice')} className="w-full">
            Back to Practice Match
          </Button>
        </div>
      </div>
    );
  }

  const sampleCases = activeProblem?.testCases || [];
  const currentResult = submitResult || runResult;

  return (
    <div className="h-screen bg-[#0d0d0d] flex flex-col text-slate-200 overflow-hidden font-sans">
      
      {/* ── TOP HEADER / NAVBAR ──────────────────────────────────── */}
      <header className="h-14 bg-[#141414] border-b border-white/5 flex items-center justify-between px-4 shrink-0 select-none">
        
        {/* Left: Problem navigation & Question pills */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/practice')}
            className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Exit Arena</span>
          </button>

          <div className="h-4 w-px bg-white/10" />

          {/* Question Navigator Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            {session.questionIds?.map((q, idx) => {
              const sol = session.solutions?.find(s => String(s.problemId) === String(q._id));
              const isPassed = sol?.status === 'passed';
              const isAttempted = sol?.status === 'failed';
              const isActive = activeIdx === idx;

              return (
                <button
                  key={q._id || idx}
                  onClick={() => setActiveIdx(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-primary-600 text-white shadow-lg shadow-primary-500/20 ring-2 ring-primary-400'
                      : isPassed
                      ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                      : isAttempted
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white border border-white/5'
                  }`}
                >
                  <span>Q{idx + 1}</span>
                  {isPassed && <Check className="h-3 w-3 text-green-400" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center: Timer & Progress */}
        <div className="hidden md:flex items-center gap-4">
          {timeRemaining !== null && (
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold border ${
              timeRemaining < 300
                ? 'bg-red-500/10 text-red-400 border-red-500/30 animate-pulse'
                : 'bg-slate-900 text-slate-300 border-white/5'
            }`}>
              <Clock className="h-3.5 w-3.5" />
              <span>{Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}</span>
            </div>
          )}

          <div className="text-xs font-semibold text-slate-400">
            Solved: <span className="text-white font-bold">{session.solvedCount || 0}</span> / {session.totalQuestions}
          </div>
        </div>

        {/* Right: Actions (Run, Submit, Finish) */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => handleRunCode()}
            loading={running}
            disabled={submitting}
            className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold"
          >
            <Play className="h-3.5 w-3.5 text-primary-400" />
            <span>Run</span>
          </Button>

          <Button
            size="sm"
            onClick={handleSubmitCode}
            loading={submitting}
            disabled={running}
            className="flex items-center gap-1.5 bg-green-600 hover:bg-green-500 text-white font-bold shadow-lg shadow-green-600/20"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Submit</span>
          </Button>

          <div className="h-4 w-px bg-white/10 mx-1 hidden sm:block" />

          <Button
            size="sm"
            variant="secondary"
            onClick={handleCompleteSession}
            className="text-xs border border-white/10 hover:border-white/20"
          >
            Finish
          </Button>

          <button
            onClick={toggleFullscreenMode}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>

      </header>

      {/* ── MAIN 3-PANEL CODING ARENA ───────────────────────────── */}
      <div className="flex-grow flex flex-col md:flex-row overflow-hidden p-2 gap-2">

        {/* ── LEFT PANEL: PROBLEM STATEMENT & HINTS & NOTES ─────── */}
        <div className="w-full md:w-[42%] lg:w-[38%] flex flex-col bg-[#141414] rounded-xl border border-white/5 overflow-hidden shrink-0">
          
          {/* Left Panel Tabs */}
          <div className="h-10 bg-[#1e1e1e] border-b border-white/5 flex items-center px-2 justify-between shrink-0">
            <div className="flex items-center h-full">
              {[
                { id: 'description', label: 'Description', icon: FileText },
                { id: 'hints', label: 'Hints', icon: Lightbulb, count: (activeProblem?.hints || []).length },
                { id: 'notes', label: 'Notes', icon: BookOpen },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveLeftTab(tab.id)}
                  className={`h-full px-3.5 flex items-center gap-1.5 text-xs font-semibold relative transition-colors ${
                    activeLeftTab === tab.id ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  {tab.label}
                  {tab.count !== undefined && tab.count > 0 && (
                    <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 rounded-full">
                      {tab.count}
                    </span>
                  )}
                  {activeLeftTab === tab.id && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500" />}
                </button>
              ))}
            </div>

            {/* Bookmark button */}
            <button
              onClick={handleToggleBookmark}
              className="text-slate-500 hover:text-yellow-400 p-1.5 rounded transition-colors"
              title={isBookmarked ? 'Bookmarked' : 'Bookmark Problem'}
            >
              {isBookmarked ? (
                <BookmarkCheck className="h-4 w-4 text-yellow-400 fill-yellow-400/30" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Left Panel Content */}
          <div className="flex-grow overflow-y-auto p-5 select-text space-y-6">

            {/* Description Tab */}
            {activeLeftTab === 'description' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-white mb-2">{activeProblem?.title}</h2>
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${diffColor[activeProblem?.difficulty] || diffColor.Medium}`}>
                      {activeProblem?.difficulty}
                    </span>
                    {(activeProblem?.topics || []).map((t, idx) => (
                      <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[11px] text-slate-400 font-medium">
                        {t}
                      </span>
                    ))}
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap font-sans">
                    {activeProblem?.description}
                  </p>
                </div>

                {/* Examples */}
                {activeProblem?.examples && activeProblem.examples.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider text-slate-400">Examples</h3>
                    {activeProblem.examples.map((ex, idx) => (
                      <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-2 font-mono text-xs">
                        <div className="flex items-center justify-between">
                          <p className="text-slate-400 font-bold font-sans">Example {idx + 1}:</p>
                          <button
                            onClick={() => handleCopy(`Input: ${ex.input}\nOutput: ${ex.output}`, `ex_${idx}`)}
                            className="text-slate-500 hover:text-slate-300 flex items-center gap-1 text-[10px] font-sans"
                          >
                            {copyFeedback[`ex_${idx}`] ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                            <span>{copyFeedback[`ex_${idx}`] ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <div>
                          <span className="text-slate-500">Input: </span>
                          <span className="text-slate-200">{ex.input}</span>
                        </div>
                        <div>
                          <span className="text-slate-500">Output: </span>
                          <span className="text-slate-200">{ex.output}</span>
                        </div>
                        {ex.explanation && (
                          <div className="pt-1 text-[11px] text-slate-400 font-sans">
                            <span className="text-slate-500 font-semibold">Explanation: </span>
                            {ex.explanation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Constraints */}
                {activeProblem?.constraints && activeProblem.constraints.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Constraints</h3>
                    <ul className="list-disc list-inside space-y-1 text-xs text-slate-400 font-mono">
                      {activeProblem.constraints.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Hints Tab */}
            {activeLeftTab === 'hints' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb className="h-5 w-5 text-yellow-400" />
                  <h3 className="text-base font-bold text-white">Progressive Hints</h3>
                </div>
                {(!activeProblem?.hints || activeProblem.hints.length === 0) ? (
                  <p className="text-xs text-slate-500">No hints available for this problem.</p>
                ) : (
                  activeProblem.hints.map((hint, idx) => {
                    const isRevealed = !!revealedHints[idx];
                    return (
                      <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-primary-400">Hint {idx + 1}</span>
                          {!isRevealed && (
                            <button
                              onClick={() => setRevealedHints(prev => ({ ...prev, [idx]: true }))}
                              className="text-xs text-slate-400 hover:text-white font-semibold transition-colors"
                            >
                              [Reveal Hint]
                            </button>
                          )}
                        </div>
                        {isRevealed ? (
                          <p className="text-xs text-slate-300 leading-relaxed">{hint}</p>
                        ) : (
                          <p className="text-xs text-slate-600 italic">Click reveal when you are stuck.</p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Notes Tab */}
            {activeLeftTab === 'notes' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white">My Private Notes</h3>
                  {noteSavedMsg && <span className="text-xs text-green-400 font-semibold">Saved!</span>}
                </div>
                <textarea
                  rows={10}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Record optimal algorithms, edge cases, time/space complexity notes for this question..."
                  className="w-full p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-primary-500 font-sans leading-relaxed"
                />
                <Button size="sm" onClick={handleSaveNote} loading={noteSaving}>
                  Save Notes
                </Button>
              </div>
            )}

          </div>
        </div>

        {/* ── RIGHT/CENTER PANELS: CODE EDITOR + RESIZABLE TEST RUNNER ────── */}
        <div ref={editorAreaRef} className="flex-1 flex flex-col overflow-hidden relative">

          {/* Top: Monaco Code Editor */}
          <div
            style={{ height: `calc(100% - ${panelHeightPercent}% - 8px)` }}
            className="flex flex-col bg-[#141414] rounded-xl border border-white/5 overflow-hidden transition-all duration-75"
          >
            
            {/* Editor Top Bar */}
            <div className="h-10 bg-[#1e1e1e] border-b border-white/5 flex items-center justify-between px-3 shrink-0">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-primary-400" />
                <select
                  value={language}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-xs font-semibold text-white focus:outline-none focus:border-primary-500"
                >
                  <option value="javascript">JavaScript (Node.js)</option>
                  <option value="python">Python 3</option>
                  <option value="cpp">C++ (GCC)</option>
                  <option value="c">C (GCC)</option>
                  <option value="java">Java (OpenJDK)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetCode}
                  className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-800 transition-colors"
                  title="Reset to starter template"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>
            </div>

            {/* Monaco Editor Component */}
            <div className="flex-grow overflow-hidden">
              <Editor
                height="100%"
                language={language === 'c' || language === 'cpp' ? 'cpp' : language}
                theme="vs-dark"
                value={code}
                onChange={(val) => setCode(val || '')}
                options={{
                  fontSize: 13,
                  minimap: { enabled: false },
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  fontFamily: 'JetBrains Mono, Fira Code, Menlo, monospace',
                }}
              />
            </div>
          </div>

          {/* ── DRAGGABLE RESIZE DIVIDER HANDLE ─────────────────────── */}
          <div
            onMouseDown={() => setIsDragging(true)}
            onTouchStart={() => setIsDragging(true)}
            className={`h-2 my-0.5 rounded cursor-row-resize flex items-center justify-center transition-all ${
              isDragging ? 'bg-primary-500/80 shadow-lg shadow-primary-500/40' : 'bg-transparent hover:bg-slate-700/60'
            }`}
            title="Drag to resize test panel"
          >
            <div className="w-12 h-1 rounded-full bg-slate-600/50 flex items-center justify-center">
              <GripHorizontal className="h-3 w-3 text-slate-400" />
            </div>
          </div>

          {/* Bottom: Resizable Test Case & Results Runner */}
          <div
            style={{ height: `${panelHeightPercent}%` }}
            className="flex flex-col bg-[#141414] rounded-xl border border-white/5 overflow-hidden transition-all duration-75"
          >
            
            {/* Runner Tabs Header */}
            <div className="h-10 bg-[#1e1e1e] border-b border-white/5 flex items-center justify-between px-2 shrink-0">
              <div className="flex items-center h-full">
                <button
                  onClick={() => setActiveRightTab('testcase')}
                  className={`h-full px-3.5 flex items-center gap-1.5 text-xs font-semibold relative transition-colors ${
                    activeRightTab === 'testcase' ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Terminal className="h-3.5 w-3.5" /> Test Cases
                  {activeRightTab === 'testcase' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500" />}
                </button>
                <button
                  onClick={() => setActiveRightTab('custom')}
                  className={`h-full px-3.5 flex items-center gap-1.5 text-xs font-semibold relative transition-colors ${
                    activeRightTab === 'custom' ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" /> Custom Test
                  {activeRightTab === 'custom' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500" />}
                </button>
                <button
                  onClick={() => setActiveRightTab('result')}
                  className={`h-full px-3.5 flex items-center gap-1.5 text-xs font-semibold relative transition-colors ${
                    activeRightTab === 'result' ? 'text-white' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Test Results
                  {currentResult && (
                    <span className={`text-[10px] px-1.5 rounded-full font-bold ${
                      currentResult.status === 'Accepted'
                        ? 'bg-green-500/20 text-green-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      {currentResult.status}
                    </span>
                  )}
                  {activeRightTab === 'result' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500" />}
                </button>
              </div>

              {/* Panel Size Presets */}
              <div className="flex items-center gap-1 text-[10px] text-slate-500 font-mono">
                <button
                  onClick={() => setPanelHeightPercent(25)}
                  className={`px-1.5 py-0.5 rounded hover:text-white ${panelHeightPercent <= 28 ? 'text-primary-400 font-bold bg-slate-800' : ''}`}
                  title="Small Panel Height"
                >
                  S
                </button>
                <button
                  onClick={() => setPanelHeightPercent(40)}
                  className={`px-1.5 py-0.5 rounded hover:text-white ${panelHeightPercent > 28 && panelHeightPercent <= 50 ? 'text-primary-400 font-bold bg-slate-800' : ''}`}
                  title="Medium Panel Height"
                >
                  M
                </button>
                <button
                  onClick={() => setPanelHeightPercent(65)}
                  className={`px-1.5 py-0.5 rounded hover:text-white ${panelHeightPercent > 50 ? 'text-primary-400 font-bold bg-slate-800' : ''}`}
                  title="Large Panel Height"
                >
                  L
                </button>
              </div>
            </div>

            {/* Runner Body */}
            <div className="flex-grow overflow-y-auto p-4 font-mono text-xs">

              {/* Test Cases View */}
              {activeRightTab === 'testcase' && (
                <div className="space-y-4">
                  {/* Case Pill Selector */}
                  <div className="flex items-center gap-2">
                    {sampleCases.map((tc, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedCaseIdx(idx)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          selectedCaseIdx === idx
                            ? 'bg-slate-700 text-white'
                            : 'bg-slate-900 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        Case {idx + 1}
                      </button>
                    ))}
                  </div>

                  {/* Selected Case Details */}
                  {sampleCases[selectedCaseIdx] && (
                    <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-slate-500 text-[11px] font-semibold font-sans">Input:</p>
                          <button
                            onClick={() => handleCopy(formatInput(sampleCases[selectedCaseIdx].input), 'tc_input')}
                            className="text-slate-500 hover:text-slate-300 flex items-center gap-1 text-[10px] font-sans"
                          >
                            {copyFeedback['tc_input'] ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                            <span>{copyFeedback['tc_input'] ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <div className="p-2.5 rounded bg-black/40 text-slate-200 border border-slate-800/60">
                          {formatInput(sampleCases[selectedCaseIdx].input)}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-slate-500 text-[11px] font-semibold font-sans">Expected Output:</p>
                          <button
                            onClick={() => handleCopy(formatOutput(sampleCases[selectedCaseIdx].expected), 'tc_exp')}
                            className="text-slate-500 hover:text-slate-300 flex items-center gap-1 text-[10px] font-sans"
                          >
                            {copyFeedback['tc_exp'] ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                            <span>{copyFeedback['tc_exp'] ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <div className="p-2.5 rounded bg-black/40 text-slate-200 border border-slate-800/60">
                          {formatOutput(sampleCases[selectedCaseIdx].expected)}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800 flex justify-end">
                        <button
                          onClick={() => handleCopy(`Input:\n${formatInput(sampleCases[selectedCaseIdx].input)}\n\nExpected Output:\n${formatOutput(sampleCases[selectedCaseIdx].expected)}`, 'tc_all')}
                          className="text-slate-400 hover:text-white flex items-center gap-1.5 text-xs font-sans font-semibold px-2 py-1 rounded bg-slate-800/50 hover:bg-slate-800 transition-colors"
                        >
                          {copyFeedback['tc_all'] ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copyFeedback['tc_all'] ? 'Copied Entire Case' : 'Copy Test Case'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Custom Test Case View */}
              {activeRightTab === 'custom' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-slate-300 font-sans">Custom Test Input (JSON / Object):</p>
                    <button
                      onClick={() => setCustomInput(JSON.stringify(activeProblem?.testCases?.[0]?.input || {}, null, 2))}
                      className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 font-sans"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset Sample
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder='{"nums": [2, 7, 11, 15], "target": 9}'
                    className="w-full p-2.5 rounded bg-black/40 text-slate-200 border border-slate-800 focus:outline-none focus:border-primary-500 font-mono text-xs"
                  />
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      onClick={handleRunCustomTest}
                      loading={running}
                      disabled={submitting}
                      className="text-xs flex items-center gap-1.5 bg-primary-600 hover:bg-primary-500"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Run Custom Test</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Execution / Evaluation Results View */}
              {activeRightTab === 'result' && (
                <div>
                  {running || submitting ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-2">
                      <Loader2 className="h-6 w-6 text-primary-400 animate-spin" />
                      <p className="text-slate-400 text-xs font-sans">
                        {running ? 'Compiling & running test cases...' : 'Executing complete hidden test suite...'}
                      </p>
                    </div>
                  ) : !runResult && !submitResult ? (
                    <div className="py-8 text-center text-slate-500 text-xs font-sans">
                      Click <strong>Run</strong> or <strong>Submit</strong> to compile and execute your code.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Overall Status Banner */}
                      {(() => {
                        const res = currentResult;
                        const isAccepted = res.status === 'Accepted';
                        return (
                          <div className={`p-4 rounded-xl border flex items-center justify-between ${
                            isAccepted
                              ? 'bg-green-500/10 border-green-500/30 text-green-400'
                              : 'bg-red-500/10 border-red-500/30 text-red-400'
                          }`}>
                            <div className="flex items-center gap-2.5">
                              {isAccepted ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
                              <div>
                                <h4 className="font-bold text-sm">{res.status}</h4>
                                <p className="text-[11px] opacity-80 font-sans">
                                  {res.passed} / {res.total} test cases passed ({res.score}%)
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {res.executionTimeMs !== undefined && (
                                <span className="text-xs font-mono opacity-70">
                                  {res.executionTimeMs} ms
                                </span>
                              )}
                              <button
                                onClick={() => handleCopy(
                                  `Verdict: ${res.status}\nPassed: ${res.passed}/${res.total} (${res.score}%)\nExecution: ${res.executionTimeMs || 0}ms\n\n${res.error || ''}`,
                                  'res_summary'
                                )}
                                className="text-xs opacity-70 hover:opacity-100 flex items-center gap-1 font-sans"
                                title="Copy Result Summary"
                              >
                                {copyFeedback['res_summary'] ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                                <span>{copyFeedback['res_summary'] ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Error details / Compiler Output if any */}
                      {currentResult?.error && (
                        <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs font-mono whitespace-pre-wrap leading-relaxed">
                          <div className="flex items-center justify-between mb-2 text-red-400 font-bold font-sans text-xs">
                            <span>{currentResult?.status === 'Compilation Error' ? 'Compiler Diagnostic Output' : 'Error Details'}</span>
                            <button
                              onClick={() => handleCopy(currentResult.error, 'err_copy')}
                              className="text-red-400 hover:text-red-200 flex items-center gap-1 text-[11px]"
                            >
                              {copyFeedback['err_copy'] ? <Check className="h-3 w-3 text-green-400" /> : <Copy className="h-3 w-3" />}
                              <span>{copyFeedback['err_copy'] ? 'Copied' : 'Copy Error'}</span>
                            </button>
                          </div>
                          {currentResult.error}
                        </div>
                      )}

                      {/* Test Case Breakdown */}
                      <div className="space-y-2">
                        {(currentResult?.results || []).map((r, i) => (
                          <div
                            key={i}
                            className={`p-3 rounded-lg border space-y-1.5 ${
                              r.passed
                                ? 'bg-slate-900/40 border-slate-800 text-slate-300'
                                : 'bg-red-950/20 border-red-500/30 text-red-300'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 font-medium">
                                {r.passed ? (
                                  <Check className="h-4 w-4 text-green-400 shrink-0" />
                                ) : (
                                  <XCircle className="h-4 w-4 text-red-400 shrink-0" />
                                )}
                                <span>Test Case {r.id || (i + 1)}: {r.status}</span>
                              </div>
                              <span className="text-[11px] text-slate-500">
                                {r.duration || 0}ms
                              </span>
                            </div>

                            {!r.passed && !r.isHidden && (r.expected !== undefined || r.output !== undefined) && (
                              <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-red-500/20 font-mono">
                                <div>
                                  <span className="text-slate-500">Expected: </span>
                                  <span className="text-green-400">{formatOutput(r.expected)}</span>
                                </div>
                                <div>
                                  <span className="text-slate-500">Actual: </span>
                                  <span className="text-red-400">{formatOutput(r.output)}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default PracticeArena;
