import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Trophy, CheckCircle2, Clock, Target, ArrowRight, RotateCcw,
  Sparkles, Award, Brain, Star, ChevronRight, Zap
} from 'lucide-react';
import Button from '../components/Button';
import { getPracticeSession } from '../services/practiceService';

const PracticeResult = () => {
  const { id: sessionId } = useParams();
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getPracticeSession(sessionId);
        setSession(res.data.data.session);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const solved = session?.solvedCount ?? 0;
  const total = session?.totalQuestions ?? 0;
  const accuracy = session?.accuracy ?? 0;
  const score = session?.overallScore ?? 0;
  const coins = session?.coinsEarned ?? 0;
  const xp = session?.xpEarned ?? 0;
  const elapsed = session?.elapsedSeconds ?? 0;

  const m = Math.floor(elapsed / 60);
  const s = elapsed % 60;
  const timeFormatted = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

  const rec = session?.aiRecommendation;

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-200 py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-2xl w-full space-y-6">

        {/* ── Main Celebration Card ──────────────────────────────── */}
        <div className="glass rounded-3xl p-8 border border-white/10 text-center relative overflow-hidden space-y-6">
          <div className="absolute -top-24 -left-24 w-60 h-60 bg-primary-500/15 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-60 h-60 bg-purple-500/15 rounded-full blur-3xl" />

          {/* Trophy Badge */}
          <div className="relative z-10">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-yellow-500 to-amber-400 p-0.5 mx-auto shadow-2xl shadow-yellow-500/20 mb-4 flex items-center justify-center">
              <div className="w-full h-full bg-[#111] rounded-[22px] flex items-center justify-center">
                <Trophy className="h-10 w-10 text-yellow-400" />
              </div>
            </div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">Practice Complete!</h1>
            <p className="text-sm text-slate-400 mt-1">
              Outstanding effort. Review your session metrics and AI recommendations below.
            </p>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
              <p className="text-xs text-slate-500 font-medium">Solved</p>
              <p className="text-2xl font-black text-white mt-1">{solved} / {total}</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
              <p className="text-xs text-slate-500 font-medium">Accuracy</p>
              <p className="text-2xl font-black text-green-400 mt-1">{accuracy}%</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
              <p className="text-xs text-slate-500 font-medium">Score</p>
              <p className="text-2xl font-black text-primary-400 mt-1">{score}</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
              <p className="text-xs text-slate-500 font-medium">Total Time</p>
              <p className="text-2xl font-black text-yellow-400 mt-1 font-mono">{timeFormatted}</p>
            </div>
          </div>

          {/* Gamification Rewards Banner */}
          {(coins > 0 || xp > 0) && (
            <div className="p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center gap-6">
              {coins > 0 && (
                <div className="flex items-center gap-2 text-yellow-400 font-bold text-sm">
                  <Star className="h-4 w-4 fill-yellow-400" /> +{coins} Coins Earned
                </div>
              )}
              {xp > 0 && (
                <div className="flex items-center gap-2 text-purple-400 font-bold text-sm">
                  <Zap className="h-4 w-4 fill-purple-400" /> +{xp} XP Earned
                </div>
              )}
            </div>
          )}

          {/* AI Growth Analysis & Recommendation */}
          {rec && (
            <div className="p-5 rounded-2xl bg-slate-900/80 border border-primary-500/20 text-left space-y-3">
              <div className="flex items-center gap-2 text-primary-400 text-xs font-bold uppercase tracking-wider">
                <Brain className="h-4 w-4" /> AI Performance Analysis
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {rec.explanation}
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <span className="text-[11px] text-slate-500 font-semibold block mb-1">Strong Areas</span>
                  <div className="flex flex-wrap gap-1">
                    {(rec.strongTopics || ['Fundamentals']).map(t => (
                      <span key={t} className="text-[10px] bg-green-500/10 text-green-400 border border-green-500/20 px-2 py-0.5 rounded">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 font-semibold block mb-1">Recommended Focus</span>
                  <div className="flex flex-wrap gap-1">
                    {(rec.recommendedTopics || ['Dynamic Programming']).map(t => (
                      <span key={t} className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <Button
              fullWidth
              onClick={() => navigate('/practice')}
              className="py-3"
            >
              Back to Practice Match
            </Button>
            <Button
              fullWidth
              variant="outline"
              onClick={() => navigate('/dashboard')}
              className="py-3"
            >
              Dashboard
            </Button>
          </div>

        </div>

      </div>
    </div>
  );
};

export default PracticeResult;
