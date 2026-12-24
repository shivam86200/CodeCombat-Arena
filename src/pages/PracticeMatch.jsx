import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Code2, Sparkles, Trophy, Clock, CheckCircle2, AlertCircle,
  Bookmark, BookmarkCheck, Search, Filter, ArrowRight, Play,
  BarChart3, History, Brain, Zap, Target, BookOpen, ChevronRight,
  Flame, Check, RotateCcw, Award, Layers
} from 'lucide-react';
import Button from '../components/Button';
import { getConfigureInfo, startPractice, getPracticeHistory, getUserStats, getDailyChallenge } from '../services/practiceService';
import { getProblems, toggleBookmark, getBookmarks } from '../services/problemService';
import { useAuth } from '../context/AuthContext';

const ALL_TOPICS = [
  'Arrays', 'Strings', 'Hashing / Hash Map', 'Two Pointers', 'Sliding Window',
  'Prefix Sum', 'Binary Search', 'Sorting', 'Linked List', 'Stack', 'Queue',
  'Deque', 'Recursion', 'Backtracking', 'Greedy', 'Heap / Priority Queue',
  'Trees', 'Binary Tree', 'BST', 'Trie', 'Graphs', 'BFS', 'DFS',
  'Topological Sort', 'Union Find / DSU', 'Shortest Path', 'Minimum Spanning Tree',
  'Dynamic Programming', '1D DP', '2D DP', 'Knapsack', 'Bit Manipulation',
  'Math', 'Intervals', 'Matrix', 'Segment Tree', 'Fenwick Tree / BIT',
  'Monotonic Stack', 'Monotonic Queue', 'Divide and Conquer',
  'Advanced Data Structures', 'Design Problems'
];

const DIFFICULTIES = [
  { id: 'Easy', label: 'Easy', desc: 'Build fundamentals and confidence.', color: 'text-green-400 border-green-500/30 bg-green-500/10' },
  { id: 'Medium', label: 'Medium', desc: 'Strengthen problem-solving skills.', color: 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10' },
  { id: 'Hard', label: 'Hard', desc: 'Challenge advanced DSA knowledge.', color: 'text-red-400 border-red-500/30 bg-red-500/10' },
  { id: 'Mixed', label: 'Mixed Difficulty', desc: 'AI-balanced difficulty progression.', color: 'text-primary-400 border-primary-500/30 bg-primary-500/10' }
];

const PRACTICE_MODES = [
  { id: 'standard', name: 'Standard Practice', desc: '5 questions, normal difficulty progression.', icon: Target, defaultCount: 5 },
  { id: 'quick', name: 'Quick Practice', desc: '1–3 questions with a short timer for quick revision.', icon: Zap, defaultCount: 3 },
  { id: 'marathon', name: 'Marathon', desc: '10–20 questions for an in-depth endurance session.', icon: Flame, defaultCount: 10 },
  { id: 'topic_mastery', name: 'Topic Mastery', desc: 'Focus strictly on selected topics with escalating difficulty.', icon: Layers, defaultCount: 5 },
  { id: 'weak_area', name: 'Weak Area Practice', desc: 'Automatically targeted to your historical weak topics.', icon: Brain, defaultCount: 5 },
  { id: 'random', name: 'Random Challenge', desc: 'Random topics and difficulty for interview unpredictability.', icon: Sparkles, defaultCount: 5 }
];

const TIME_LIMITS = [
  { id: 0, label: 'No Time Limit' },
  { id: -1, label: 'Auto Time (Recommended)' },
  { id: 10, label: '10 Minutes' },
  { id: 15, label: '15 Minutes' },
  { id: 30, label: '30 Minutes' },
  { id: 45, label: '45 Minutes' },
  { id: 60, label: '60 Minutes' },
  { id: 90, label: '90 Minutes' },
];

const QUESTION_COUNTS = [1, 3, 5, 10, 15, 20];

const PracticeMatch = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState('configure'); // 'configure', 'problems', 'saved', 'history', 'analytics'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Config State
  const [selectedTopics, setSelectedTopics] = useState(['Arrays', 'Two Pointers']);
  const [selectedDiffs, setSelectedDiffs] = useState(['Medium']);
  const [selectedCount, setSelectedCount] = useState(5);
  const [customCount, setCustomCount] = useState('');
  const [selectedMode, setSelectedMode] = useState('standard');
  const [selectedTime, setSelectedTime] = useState(-1);
  const [includeSolved, setIncludeSolved] = useState(false);

  // Meta info from backend
  const [metaInfo, setMetaInfo] = useState({ totalProblems: 0, topicsMap: {}, weakTopics: [], strongTopics: [] });
  const [dailyChallenge, setDailyChallenge] = useState(null);

  // Problem Bank State
  const [problems, setProblems] = useState([]);
  const [problemsLoading, setProblemsLoading] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [bankTopic, setBankTopic] = useState('All');
  const [bankDiff, setBankDiff] = useState('All');
  const [bankStatus, setBankStatus] = useState('all');
  const [bankSort, setBankSort] = useState('recommended');
  const [bankPage, setBankPage] = useState(1);
  const [bankTotalPages, setBankTotalPages] = useState(1);
  const [totalFilteredProblems, setTotalFilteredProblems] = useState(0);

  // Saved & History & Analytics
  const [savedProblems, setSavedProblems] = useState([]);
  const [history, setHistory] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  // Fetch initial config meta & daily challenge
  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const [configRes, dailyRes] = await Promise.all([
          getConfigureInfo(),
          getDailyChallenge().catch(() => ({ data: { data: null } })),
        ]);
        setMetaInfo(configRes.data.data);
        setDailyChallenge(dailyRes.data.data);
      } catch (err) {
        console.error('Failed to load practice metadata', err);
      }
    };
    fetchMeta();
  }, []);

  // Fetch Problem Bank
  useEffect(() => {
    if (activeTab === 'problems') {
      fetchProblems();
    } else if (activeTab === 'saved') {
      fetchSaved();
    } else if (activeTab === 'history') {
      fetchHistory();
    } else if (activeTab === 'analytics') {
      fetchAnalytics();
    }
  }, [activeTab, bankPage, bankTopic, bankDiff, bankStatus, bankSort]);

  const fetchProblems = async () => {
    setProblemsLoading(true);
    try {
      const res = await getProblems({
        page: bankPage,
        limit: 12,
        search: bankSearch,
        topic: bankTopic === 'All' ? undefined : bankTopic,
        difficulty: bankDiff === 'All' ? undefined : bankDiff,
        status: bankStatus === 'all' ? undefined : bankStatus,
        sort: bankSort,
      });
      setProblems(res.data.data.problems);
      setBankTotalPages(res.data.data.pagination.totalPages || 1);
      setTotalFilteredProblems(res.data.data.pagination.total || 0);
    } catch (err) {
      console.error(err);
    } finally {
      setProblemsLoading(false);
    }
  };

  const fetchSaved = async () => {
    try {
      const res = await getBookmarks();
      setSavedProblems(res.data.data.problems);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await getPracticeHistory(1, 15);
      setHistory(res.data.data.sessions);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await getUserStats();
      setAnalytics(res.data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleBookmark = async (problemId, e) => {
    e.stopPropagation();
    try {
      const res = await toggleBookmark(problemId);
      const isBookmarked = res.data.data.isBookmarked;
      setProblems(prev => prev.map(p => p._id === problemId ? { ...p, isBookmarked } : p));
      setSavedProblems(prev => prev.filter(p => p._id !== problemId));
    } catch (err) {
      console.error(err);
    }
  };

  // Topic selection helpers
  const toggleTopic = (topic) => {
    setSelectedTopics(prev => {
      if (prev.includes(topic)) {
        return prev.filter(t => t !== topic);
      }
      return [...prev, topic];
    });
  };

  const selectAllTopics = () => setSelectedTopics([...ALL_TOPICS]);
  const clearAllTopics = () => setSelectedTopics([]);

  // Difficulty selection helpers
  const toggleDifficulty = (diffId) => {
    if (diffId === 'Mixed') {
      setSelectedDiffs(['Mixed']);
      return;
    }
    setSelectedDiffs(prev => {
      const filtered = prev.filter(d => d !== 'Mixed');
      if (filtered.includes(diffId)) {
        const next = filtered.filter(d => d !== diffId);
        return next.length > 0 ? next : ['Medium'];
      }
      return [...filtered, diffId];
    });
  };

  // Start Session
  const handleStartPractice = async (overrideConfig = {}) => {
    const finalTopics = overrideConfig.selectedTopics || selectedTopics;
    if ((!finalTopics || finalTopics.length === 0) && overrideConfig.mode !== 'random') {
      setError('Please select at least one DSA topic to practice.');
      return;
    }

    setLoading(true);
    setError('');

    const countToUse = overrideConfig.count || (customCount ? parseInt(customCount) : selectedCount);

    try {
      const config = {
        mode: overrideConfig.mode || selectedMode,
        selectedTopics: finalTopics,
        difficulties: overrideConfig.difficulties || selectedDiffs,
        count: countToUse,
        timeLimit: overrideConfig.timeLimit !== undefined ? overrideConfig.timeLimit : (selectedTime === -1 ? 'auto' : selectedTime),
        includePreviouslySolved: overrideConfig.includePreviouslySolved ?? includeSolved,
      };

      const res = await startPractice(config);
      const sessionId = res.data.data.session._id;
      navigate(`/practice/session/${sessionId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initialize practice session.');
    } finally {
      setLoading(false);
    }
  };

  // Direct Problem Start
  const handleStartSingleProblem = async (problem) => {
    handleStartPractice({
      mode: 'standard',
      selectedTopics: problem.topics || ['Arrays'],
      difficulties: [problem.difficulty],
      count: 1,
      timeLimit: 30,
      includePreviouslySolved: true,
    });
  };

  // Available questions estimate
  const estimatedAvailable = selectedTopics.reduce(
    (acc, t) => acc + (metaInfo.topicsMap[t] || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* ── Page Header ────────────────────────────────────────── */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-primary-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-primary-500/20">
                <Code2 className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-extrabold text-white tracking-tight">Practice Match</h1>
                <p className="text-sm text-slate-400 mt-0.5">
                  Sharpen your DSA skills, practice at your level, and prepare for competitive coding battles.
                </p>
              </div>
            </div>
          </div>

          {/* Daily Challenge Card */}
          {dailyChallenge?.problem && (
            <div className="glass rounded-xl p-3 px-4 border border-primary-500/30 flex items-center gap-4 bg-primary-950/20">
              <div className="w-9 h-9 rounded-lg bg-primary-600/30 border border-primary-500/40 flex items-center justify-center text-primary-400 shrink-0">
                <Flame className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-primary-400 uppercase tracking-wider">Today's Daily Challenge</span>
                  {dailyChallenge.isCompleted && (
                    <span className="text-[10px] bg-green-500/20 text-green-400 px-1.5 py-0.2 rounded font-medium">Solved</span>
                  )}
                </div>
                <p className="text-xs font-semibold text-white truncate max-w-[180px]">{dailyChallenge.problem.title}</p>
              </div>
              <Button
                size="sm"
                onClick={() => handleStartSingleProblem(dailyChallenge.problem)}
                className="text-xs shrink-0 py-1.5 px-3"
              >
                Solve <ArrowRight className="h-3 w-3 ml-1" />
              </Button>
            </div>
          )}
        </div>

        {/* ── Navigation Tabs ──────────────────────────────────────── */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto">
          {[
            { id: 'configure', label: 'Configure Practice', icon: Target },
            { id: 'problems', label: 'Problem Bank (300+)', icon: BookOpen, count: metaInfo.totalProblems },
            { id: 'saved', label: 'Saved Problems', icon: Bookmark },
            { id: 'history', label: 'Practice History', icon: History },
            { id: 'analytics', label: 'Skill Analytics', icon: BarChart3 },
          ].map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all shrink-0 ${
                  active
                    ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 font-mono">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Error Banner ─────────────────────────────────────────── */}
        {error && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
            TAB 1: CONFIGURE PRACTICE (STEPS 1 - 5)
           ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'configure' && (
          <div className="space-y-8">

            {/* Smart AI Recommendation Banner */}
            <div className="glass rounded-2xl p-6 border border-primary-500/30 bg-gradient-to-r from-primary-950/40 via-slate-900/60 to-purple-950/30 relative overflow-hidden group">
              <div className="absolute -right-16 -top-16 w-52 h-52 bg-primary-500/10 rounded-full blur-3xl" />
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-500/20 text-primary-400 border border-primary-500/30 flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> SMART RECOMMENDATION
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-white">Let AI Curate Your Practice Set</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Our AI analyzes your solved problems, wrong submissions, and topic accuracies to assemble an optimal practice set targeted to your growth areas.
                  </p>
                  {metaInfo.weakTopics && metaInfo.weakTopics.length > 0 && (
                    <div className="flex items-center gap-2 pt-1 text-xs text-amber-400">
                      <span>Detected growth areas:</span>
                      {metaInfo.weakTopics.slice(0, 3).map(t => (
                        <span key={t} className="px-2 py-0.5 bg-amber-500/10 rounded border border-amber-500/20 text-[11px]">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  onClick={() => handleStartPractice({ mode: 'ai_smart' })}
                  loading={loading}
                  className="shrink-0 bg-gradient-to-r from-primary-500 to-cyan-500 shadow-xl shadow-primary-500/20"
                >
                  <Sparkles className="h-4 w-4 mr-2" /> Start AI Practice
                </Button>
              </div>
            </div>

            {/* ── STEP 1: SELECT DSA TOPICS ────────────────────────── */}
            <div className="glass rounded-2xl p-6 border border-white/5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-primary-600 text-white font-bold text-xs flex items-center justify-center">1</span>
                    <h2 className="text-lg font-bold text-white">Select DSA Topics</h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Choose one or multiple topics from our complete library.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-primary-400">
                    Selected Topics: <strong>{selectedTopics.length}</strong> / {ALL_TOPICS.length}
                  </span>
                  <button
                    onClick={selectAllTopics}
                    className="text-xs text-primary-400 hover:text-primary-300 font-semibold transition-colors"
                  >
                    [Select All]
                  </button>
                  <button
                    onClick={clearAllTopics}
                    className="text-xs text-slate-400 hover:text-slate-300 font-semibold transition-colors"
                  >
                    [Clear All]
                  </button>
                </div>
              </div>

              {/* Topics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 pt-2">
                {ALL_TOPICS.map(topic => {
                  const isSelected = selectedTopics.includes(topic);
                  const count = metaInfo.topicsMap[topic] || 0;
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleTopic(topic)}
                      className={`text-left p-3 rounded-xl border text-xs font-medium transition-all relative flex flex-col justify-between h-20 ${
                        isSelected
                          ? 'border-primary-500 bg-primary-600/20 text-white shadow-md shadow-primary-900/20'
                          : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <span className="line-clamp-2 leading-tight">{topic}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-primary-400 shrink-0 ml-1" />}
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono mt-2">
                        {count} questions
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── STEP 2: DIFFICULTY SELECTION ─────────────────────── */}
            <div className="glass rounded-2xl p-6 border border-white/5 space-y-4">
              <div className="border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary-600 text-white font-bold text-xs flex items-center justify-center">2</span>
                  <h2 className="text-lg font-bold text-white">Difficulty Selection</h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">Select one or combine multiple difficulties.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {DIFFICULTIES.map(diff => {
                  const isSelected = selectedDiffs.includes(diff.id);
                  return (
                    <button
                      key={diff.id}
                      type="button"
                      onClick={() => toggleDifficulty(diff.id)}
                      className={`p-5 rounded-xl border text-left transition-all relative ${
                        isSelected
                          ? `ring-2 ring-primary-500 ${diff.color}`
                          : 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-base font-bold text-white">{diff.label}</h4>
                        {isSelected && <Check className="h-4 w-4 text-primary-400" />}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{diff.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── STEP 3: QUESTION COUNT ──────────────────────────── */}
            <div className="glass rounded-2xl p-6 border border-white/5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-primary-600 text-white font-bold text-xs flex items-center justify-center">3</span>
                    <h2 className="text-lg font-bold text-white">Number of Questions</h2>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Choose session length or enter a custom amount.</p>
                </div>
                <div className="text-xs font-mono text-slate-400">
                  Estimated Available: <span className="text-white font-bold">{estimatedAvailable}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {QUESTION_COUNTS.map(cnt => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => { setSelectedCount(cnt); setCustomCount(''); }}
                    className={`px-5 py-2.5 rounded-xl text-sm font-bold border transition-all ${
                      selectedCount === cnt && !customCount
                        ? 'border-primary-500 bg-primary-600 text-white shadow-lg shadow-primary-500/20'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    {cnt} {cnt === 1 ? 'Question' : 'Questions'}
                  </button>
                ))}

                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-xs text-slate-400 font-medium">Custom:</span>
                  <input
                    type="number"
                    min="1"
                    max="25"
                    placeholder="1-25"
                    value={customCount}
                    onChange={(e) => setCustomCount(e.target.value)}
                    className="w-20 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm font-mono focus:outline-none focus:border-primary-500"
                  />
                </div>
              </div>
            </div>

            {/* ── STEP 4: PRACTICE MODES ───────────────────────────── */}
            <div className="glass rounded-2xl p-6 border border-white/5 space-y-4">
              <div className="border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary-600 text-white font-bold text-xs flex items-center justify-center">4</span>
                  <h2 className="text-lg font-bold text-white">Practice Modes</h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">Select an adaptive structure for this session.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {PRACTICE_MODES.map(mode => {
                  const isSelected = selectedMode === mode.id;
                  const Icon = mode.icon;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => {
                        setSelectedMode(mode.id);
                        if (!customCount) setSelectedCount(mode.defaultCount);
                      }}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'border-primary-500 bg-primary-600/15 ring-2 ring-primary-500/20 text-white'
                          : 'border-slate-800 bg-slate-900/40 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 mb-1.5">
                        <Icon className={`h-4 w-4 ${isSelected ? 'text-primary-400' : 'text-slate-500'}`} />
                        <h4 className="font-bold text-sm text-white">{mode.name}</h4>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{mode.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── STEP 5: TIME LIMIT & OPTIONS ─────────────────────── */}
            <div className="glass rounded-2xl p-6 border border-white/5 space-y-6">
              <div className="border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary-600 text-white font-bold text-xs flex items-center justify-center">5</span>
                  <h2 className="text-lg font-bold text-white">Time Limit & Settings</h2>
                </div>
                <p className="text-xs text-slate-400 mt-1">Manage session countdown and solved question preferences.</p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {TIME_LIMITS.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTime(t.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      selectedTime === t.id
                        ? 'border-primary-500 bg-primary-600 text-white'
                        : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <Clock className="h-3 w-3 inline mr-1.5 opacity-70" />
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Include Solved Toggle */}
              <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">Include Previously Solved Questions</p>
                  <p className="text-xs text-slate-400">
                    If OFF (default), we prioritize unattempted problems for fresh learning. Turn ON for revision.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIncludeSolved(!includeSolved)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${
                    includeSolved ? 'bg-primary-600' : 'bg-slate-800'
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform absolute top-1 ${
                    includeSolved ? 'right-1' : 'left-1'
                  }`} />
                </button>
              </div>
            </div>

            {/* ── START PRACTICE BUTTON ────────────────────────────── */}
            <div className="flex items-center justify-end gap-4 pt-4">
              <Button
                size="lg"
                loading={loading}
                disabled={selectedTopics.length === 0 && selectedMode !== 'random'}
                onClick={() => handleStartPractice()}
                className="px-8 py-3.5 text-base font-bold shadow-2xl shadow-primary-600/30"
              >
                <Play className="h-5 w-5 mr-2 fill-white" /> Start Practice Arena
              </Button>
            </div>

          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
            TAB 2: PROBLEM BANK (300+ DSA PROBLEMS)
           ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'problems' && (
          <div className="space-y-6">

            {/* Filter Controls Bar */}
            <div className="glass rounded-2xl p-5 border border-white/5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search 300+ problems..."
                    value={bankSearch}
                    onChange={(e) => { setBankSearch(e.target.value); setBankPage(1); }}
                    onKeyDown={(e) => e.key === 'Enter' && fetchProblems()}
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white focus:outline-none focus:border-primary-500"
                  />
                </div>

                {/* Topic Filter */}
                <select
                  value={bankTopic}
                  onChange={(e) => { setBankTopic(e.target.value); setBankPage(1); }}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-300 focus:outline-none focus:border-primary-500"
                >
                  <option value="All">All Topics</option>
                  {ALL_TOPICS.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>

                {/* Difficulty Filter */}
                <select
                  value={bankDiff}
                  onChange={(e) => { setBankDiff(e.target.value); setBankPage(1); }}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-300 focus:outline-none focus:border-primary-500"
                >
                  <option value="All">All Difficulties</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>

                {/* Sort Option */}
                <select
                  value={bankSort}
                  onChange={(e) => { setBankSort(e.target.value); setBankPage(1); }}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-300 focus:outline-none focus:border-primary-500"
                >
                  <option value="recommended">Sort: Recommended</option>
                  <option value="diff_asc">Difficulty: Low → High</option>
                  <option value="diff_desc">Difficulty: High → Low</option>
                  <option value="popularity">Most Popular</option>
                  <option value="newest">Newest</option>
                </select>
              </div>

              {/* Status pills */}
              <div className="flex items-center justify-between border-t border-white/5 pt-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Status:</span>
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'solved', label: '✓ Solved' },
                    { id: 'attempted', label: '◐ Attempted' },
                    { id: 'unattempted', label: '○ Unattempted' },
                  ].map(s => (
                    <button
                      key={s.id}
                      onClick={() => { setBankStatus(s.id); setBankPage(1); }}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        bankStatus === s.id
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-slate-500 font-mono">
                  Showing {problems.length} of {totalFilteredProblems} problems
                </span>
              </div>
            </div>

            {/* Problems Grid */}
            {problemsLoading ? (
              <div className="py-20 flex justify-center items-center">
                <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : problems.length === 0 ? (
              <div className="glass rounded-2xl p-12 text-center border border-white/5 space-y-3">
                <BookOpen className="h-12 w-12 text-slate-600 mx-auto" />
                <h3 className="text-lg font-bold text-white">No Problems Found</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  No DSA questions match your current search and filter settings. Try relaxing your filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {problems.map(prob => {
                  const diffBadge = {
                    Easy: 'text-green-400 bg-green-500/10 border-green-500/20',
                    Medium: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
                    Hard: 'text-red-400 bg-red-500/10 border-red-500/20',
                  }[prob.difficulty] || 'text-slate-400 bg-slate-800';

                  return (
                    <div
                      key={prob._id}
                      className="glass rounded-xl p-5 border border-white/5 hover:border-slate-700 transition-all flex flex-col justify-between group"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <h4 className="font-bold text-sm text-white group-hover:text-primary-300 transition-colors line-clamp-1">
                            {prob.title}
                          </h4>
                          <button
                            onClick={(e) => handleToggleBookmark(prob._id, e)}
                            className="text-slate-500 hover:text-yellow-400 transition-colors p-1"
                          >
                            {prob.isBookmarked ? (
                              <BookmarkCheck className="h-4 w-4 text-yellow-400 fill-yellow-400/30" />
                            ) : (
                              <Bookmark className="h-4 w-4" />
                            )}
                          </button>
                        </div>

                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${diffBadge}`}>
                            {prob.difficulty}
                          </span>
                          {prob.isSolved ? (
                            <span className="text-[11px] font-semibold text-green-400 flex items-center gap-1">
                              <CheckCircle2 className="h-3 w-3" /> Solved
                            </span>
                          ) : prob.isAttempted ? (
                            <span className="text-[11px] font-semibold text-yellow-400">◐ Attempted</span>
                          ) : (
                            <span className="text-[11px] text-slate-500">○ Unattempted</span>
                          )}
                          <span className="text-[10px] text-slate-500 font-mono ml-auto">
                            {prob.acceptanceRate}% acc
                          </span>
                        </div>

                        {/* Topics */}
                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {(prob.topics || []).slice(0, 3).map(t => (
                            <span key={t} className="text-[10px] bg-slate-800/80 text-slate-400 px-2 py-0.5 rounded">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Clock className="h-3 w-3" /> ~15 min
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleStartSingleProblem(prob)}
                          className="text-xs text-primary-400 hover:text-primary-300 font-semibold p-0 hover:bg-transparent"
                        >
                          Start Problem →
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination Controls */}
            {bankTotalPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-6">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={bankPage <= 1}
                  onClick={() => setBankPage(p => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="text-xs font-mono text-slate-400">
                  Page {bankPage} of {bankTotalPages}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={bankPage >= bankTotalPages}
                  onClick={() => setBankPage(p => Math.min(bankTotalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            )}

          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
            TAB 3: MY SAVED PROBLEMS
           ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'saved' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-white/5 pb-4">
              <div>
                <h3 className="text-xl font-bold text-white">Bookmarked Problems</h3>
                <p className="text-xs text-slate-400 mt-0.5">Quickly revisit questions you saved for revision.</p>
              </div>
              <span className="text-xs font-mono text-primary-400">{savedProblems.length} saved</span>
            </div>

            {savedProblems.length === 0 ? (
              <div className="glass rounded-2xl p-12 text-center border border-white/5 space-y-3">
                <Bookmark className="h-12 w-12 text-slate-600 mx-auto" />
                <h3 className="text-lg font-bold text-white">No Saved Problems Yet</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  Click the bookmark icon on any problem in the Problem Bank or Coding Arena to save it here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {savedProblems.map(prob => (
                  <div key={prob._id} className="glass rounded-xl p-5 border border-white/5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="font-bold text-sm text-white">{prob.title}</h4>
                        <button
                          onClick={(e) => handleToggleBookmark(prob._id, e)}
                          className="text-yellow-400 hover:text-red-400 transition-colors p-1"
                        >
                          <BookmarkCheck className="h-4 w-4 fill-yellow-400/30" />
                        </button>
                      </div>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded border border-slate-700 bg-slate-800 text-slate-300">
                        {prob.difficulty}
                      </span>
                    </div>
                    <div className="pt-4 mt-4 border-t border-white/5 flex justify-end">
                      <Button size="sm" onClick={() => handleStartSingleProblem(prob)}>
                        Practice Now <ArrowRight className="h-3 w-3 ml-1" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
            TAB 4: PRACTICE HISTORY
           ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'history' && (
          <div className="glass rounded-2xl p-6 border border-white/5 space-y-6">
            <div className="border-b border-white/5 pb-4">
              <h3 className="text-xl font-bold text-white">My Practice History</h3>
              <p className="text-xs text-slate-400 mt-0.5">Review your past solo sessions and accuracy progression.</p>
            </div>

            {history.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">
                No completed sessions yet. Start your first practice match!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-slate-500 uppercase tracking-wider border-b border-white/5">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Mode</th>
                      <th className="py-3 px-4">Topics</th>
                      <th className="py-3 px-4">Solved</th>
                      <th className="py-3 px-4">Accuracy</th>
                      <th className="py-3 px-4">Score</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {history.map(sess => (
                      <tr key={sess._id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3.5 px-4 text-slate-400 font-mono">
                          {new Date(sess.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-white uppercase text-[10px]">
                          {sess.mode.replace('_', ' ')}
                        </td>
                        <td className="py-3.5 px-4 text-slate-300 max-w-[200px] truncate">
                          {(sess.selectedTopics || []).slice(0, 2).join(', ')}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-white">
                          {sess.solvedCount || 0} / {sess.totalQuestions}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`font-bold ${
                            sess.accuracy >= 70 ? 'text-green-400' : sess.accuracy >= 40 ? 'text-yellow-400' : 'text-red-400'
                          }`}>
                            {sess.accuracy || 0}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-primary-400">
                          {sess.overallScore || 0}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/practice/session/${sess._id}/result`)}
                            className="text-xs"
                          >
                            View Result →
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════
            TAB 5: SKILL ANALYTICS & WEAK TOPIC DETECTION
           ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Stat Highlights */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="glass rounded-xl p-5 border border-white/5">
                <p className="text-xs text-slate-500 font-medium">Problems Solved</p>
                <p className="text-3xl font-extrabold text-white mt-1">{analytics?.totalSolved || 0}</p>
              </div>
              <div className="glass rounded-xl p-5 border border-white/5">
                <p className="text-xs text-slate-500 font-medium">Overall Accuracy</p>
                <p className="text-3xl font-extrabold text-green-400 mt-1">{analytics?.overallAccuracy || 0}%</p>
              </div>
              <div className="glass rounded-xl p-5 border border-white/5">
                <p className="text-xs text-slate-500 font-medium">Total Attempts</p>
                <p className="text-3xl font-extrabold text-primary-400 mt-1">{analytics?.totalAttempts || 0}</p>
              </div>
              <div className="glass rounded-xl p-5 border border-white/5">
                <p className="text-xs text-slate-500 font-medium">Avg Solve Time</p>
                <p className="text-3xl font-extrabold text-yellow-400 mt-1 font-mono">
                  {Math.floor((analytics?.avgSolveTimeSeconds || 0) / 60)}m {(analytics?.avgSolveTimeSeconds || 0) % 60}s
                </p>
              </div>
            </div>

            {/* Topic Mastery Breakdown */}
            <div className="glass rounded-2xl p-6 border border-white/5 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-4">
                <div>
                  <h3 className="text-xl font-bold text-white">Topic Performance & Mastery</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Topics below 60% accuracy are flagged for targeted reinforcement.
                  </p>
                </div>
                {analytics?.weakTopics && analytics.weakTopics.length > 0 && (
                  <Button
                    size="sm"
                    onClick={() => handleStartPractice({ mode: 'weak_area', selectedTopics: analytics.weakTopics })}
                    className="bg-amber-500 hover:bg-amber-400 text-black font-bold"
                  >
                    <Brain className="h-4 w-4 mr-1.5" /> Practice Weak Areas
                  </Button>
                )}
              </div>

              {(!analytics?.topicBreakdown || analytics.topicBreakdown.length === 0) ? (
                <div className="py-12 text-center text-slate-500 text-sm">
                  Solve problems to build your skill analytics matrix.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analytics.topicBreakdown.map(tb => (
                    <div key={tb.topic} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-white">{tb.topic}</span>
                        {tb.needsPractice ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/30">
                            Needs Practice
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-slate-500 font-mono">
                            {tb.passed}/{tb.total} passed
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-grow h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              tb.accuracy >= 75 ? 'bg-green-500' : tb.accuracy >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${tb.accuracy}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono font-bold text-slate-300 w-10 text-right">
                          {tb.accuracy}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default PracticeMatch;
