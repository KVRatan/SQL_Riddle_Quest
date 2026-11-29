import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import Editor from '@monaco-editor/react';
import { 
  Play, Terminal, Database, BookOpen, AlertCircle, CheckCircle2, 
  ChevronLeft, Star, Layers, Zap, ArrowRight, Trophy, Sparkles 
} from 'lucide-react';

export default function Arena() {
  const { id } = useParams();
  const [riddle, setRiddle] = useState(null);
  const [currentLevelIndex, setCurrentLevelIndex] = useState(0);
  const [query, setQuery] = useState('-- Write your SQL query here\n');
  const [output, setOutput] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [evalData, setEvalData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [solvedLevelIds, setSolvedLevelIds] = useState(new Set());
  
  // Rating state
  const [userRating, setUserRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);
  const [ratingLoading, setRatingLoading] = useState(false);

  useEffect(() => {
    const fetchRiddle = async () => {
      try {
        const token = localStorage.getItem('token');
        const [riddleRes, userRes] = await Promise.all([
          axios.get(`http://localhost:3000/api/riddles/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('http://localhost:3000/api/users/me', {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        const rData = riddleRes.data;
        setRiddle(rData);
        setAverageRating(rData.averageRating || 0);
        setRatingCount(rData.ratingCount || 0);
        setUserRating(rData.myRating || 0);

        // Find which levels of this riddle the user already solved
        if (userRes.data?.attempts) {
          const solvedSet = new Set(
            userRes.data.attempts
              .filter(a => a.riddleId === parseInt(id) && a.isSuccess)
              .map(a => a.levelId || (rData.levels?.[0]?.id))
          );
          setSolvedLevelIds(solvedSet);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchRiddle();
  }, [id]);

  const currentLevel = riddle?.levels?.[currentLevelIndex] || {
    id: 0,
    levelNumber: 1,
    title: riddle?.title,
    instructions: riddle?.story,
    setupScript: riddle?.setupScript,
    points: 100
  };

  const effectiveSetupScript = (currentLevel.setupScript && currentLevel.setupScript.trim().length > 0)
    ? currentLevel.setupScript
    : riddle?.setupScript || '';

  const handleRun = async () => {
    setLoading(true);
    setError(null);
    setOutput(null);
    setSuccess(false);
    setEvalData(null);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('http://localhost:3000/api/evaluate', 
        { 
          riddle_id: id, 
          level_id: currentLevel.id,
          level_number: currentLevel.levelNumber,
          user_sql: query 
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setSuccess(res.data.success);
      setOutput(res.data.output);
      setEvalData(res.data);
      if (res.data.success) {
        setSolvedLevelIds(prev => new Set([...prev, currentLevel.id]));
      } else {
        setError(res.data.message);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRate = async (stars) => {
    setRatingLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`http://localhost:3000/api/riddles/${id}/rate`, 
        { rating: stars },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setUserRating(stars);
      setAverageRating(res.data.averageRating);
      setRatingCount(res.data.ratingCount);
    } catch (err) {
      console.error('Rating failed', err);
    } finally {
      setRatingLoading(false);
    }
  };

  const handleNextLevel = () => {
    if (currentLevelIndex < (riddle.levels?.length || 1) - 1) {
      setCurrentLevelIndex(prev => prev + 1);
      setOutput(null);
      setError(null);
      setSuccess(false);
      setEvalData(null);
      setQuery('-- Write your query for the next level\n');
    }
  };

  if (!riddle) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
    </div>
  );

  const levelsList = riddle.levels || [currentLevel];

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-4rem)] bg-slate-950 text-slate-200 overflow-hidden">
      {/* Left Pane: Narrative & Schema */}
      <div className="w-full md:w-5/12 lg:w-4/12 border-r border-slate-800 bg-slate-900/60 flex flex-col h-full overflow-hidden">
        
        {/* Header Bar */}
        <div className="p-4 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md flex items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link to="/dashboard" className="p-2 hover:bg-slate-800 rounded-xl transition-colors text-slate-400 hover:text-slate-200">
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-base font-bold truncate text-slate-100">{riddle.title}</h1>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${
                  riddle.difficulty.toLowerCase() === 'beginner' 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                    : riddle.difficulty.toLowerCase() === 'intermediate' 
                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' 
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}>
                  {riddle.difficulty}
                </span>

                {/* Rating Display */}
                <div className="flex items-center gap-1 text-xs text-amber-400 font-semibold">
                  <Star className="w-3 h-3 fill-amber-400" />
                  <span>{averageRating > 0 ? averageRating : 'Unrated'}</span>
                  {ratingCount > 0 && <span className="text-[10px] text-slate-500 font-normal">({ratingCount})</span>}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Level Progression Tabs */}
        {levelsList.length > 1 && (
          <div className="px-4 py-2 bg-slate-950/80 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto custom-scrollbar flex-shrink-0">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              Levels:
            </span>
            {levelsList.map((lvl, idx) => {
              const isSelected = idx === currentLevelIndex;
              const isLevelSolved = solvedLevelIds.has(lvl.id);
              return (
                <button
                  key={lvl.id || idx}
                  onClick={() => {
                    setCurrentLevelIndex(idx);
                    setOutput(null);
                    setError(null);
                    setSuccess(false);
                    setEvalData(null);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                      : isLevelSolved
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {isLevelSolved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                  <span>Lvl {lvl.levelNumber}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Narrative & Instructions Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6 custom-scrollbar">
          
          {/* Level Info Banner */}
          <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-2xl space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                Level {currentLevel.levelNumber} of {levelsList.length}
              </span>
              <span className="text-amber-400 font-bold flex items-center gap-1">
                <Star className="w-3 h-3 fill-amber-400" />
                {currentLevel.points || 100} Base XP
              </span>
            </div>
            <h2 className="text-base font-bold text-slate-100">
              {currentLevel.title || `Level ${currentLevel.levelNumber}`}
            </h2>
          </div>

          {/* Level Objective */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-widest">
              <BookOpen className="w-4 h-4" /> Level Mission & Objective
            </h3>
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 text-slate-300 text-sm leading-relaxed whitespace-pre-line shadow-inner">
              {currentLevel.instructions || riddle.story}
            </div>
          </section>

          {/* Global Story (if different from level instructions) */}
          {currentLevel.instructions !== riddle.story && riddle.story && (
            <section className="space-y-2">
              <h3 className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
                <BookOpen className="w-4 h-4" /> Background Story
              </h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                {riddle.story}
              </p>
            </section>
          )}
          
          {/* Schema Details */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-widest">
              <Database className="w-4 h-4" /> Database Schema (SQLite)
            </h3>
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 overflow-x-auto custom-scrollbar">
              <pre className="text-xs text-slate-300 font-mono leading-relaxed">
                {effectiveSetupScript.split(/INSERT\s+INTO/i)[0].trim()}
              </pre>
            </div>
          </section>

          {/* Riddle Rating Interactive Section */}
          <section className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">Rate this Riddle:</span>
              <span className="text-slate-500 text-[11px]">
                {userRating > 0 ? `You rated: ${userRating} ★` : 'Click to rate'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  disabled={ratingLoading}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => handleRate(star)}
                  className="p-1 hover:scale-125 transition-transform"
                >
                  <Star 
                    className={`w-5 h-5 ${
                      (hoverRating || userRating) >= star 
                        ? 'text-amber-400 fill-amber-400' 
                        : 'text-slate-600'
                    }`} 
                  />
                </button>
              ))}
              {averageRating > 0 && (
                <span className="text-xs text-slate-400 ml-2 font-mono">
                  Avg: {averageRating}/5 ({ratingCount})
                </span>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Right Pane: IDE and Output */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-950 h-full">
        {/* Editor Pane */}
        <div className="flex-[3] flex flex-col min-h-0 border-b border-slate-800 relative">
          <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800">
            <div className="flex items-center gap-2 text-slate-400">
              <Terminal className="w-4 h-4 text-indigo-400" />
              <span className="text-xs md:text-sm font-medium">
                query_level_{currentLevel.levelNumber}.sql
              </span>
            </div>
            
            <button 
              onClick={handleRun}
              disabled={loading}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-400 text-white px-4 py-1.5 rounded-xl text-xs md:text-sm font-medium transition-all shadow-lg shadow-indigo-600/20"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-slate-300 border-t-transparent"></div>
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              <span>Run & Submit Query</span>
            </button>
          </div>

          <div className="flex-1 relative">
            <Editor
              height="100%"
              defaultLanguage="sql"
              theme="vs-dark"
              value={query}
              onChange={setQuery}
              options={{ 
                minimap: { enabled: false }, 
                fontSize: 14,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                padding: { top: 16 },
                scrollBeyondLastLine: false,
                smoothScrolling: true
              }}
            />
          </div>
        </div>

        {/* Output Grid Pane */}
        <div className="flex-[2] flex flex-col min-h-0 bg-slate-900/30">
          <div className="px-4 py-2 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between text-xs font-medium text-slate-400">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>Execution Output Console</span>
            </div>
            {evalData && (
              <span className="font-mono text-slate-400">
                Time: {evalData.executionTimeMs}ms
              </span>
            )}
          </div>

          <div className="flex-1 overflow-auto p-4 custom-scrollbar space-y-4">
            {!output && !error && !loading && (
              <div className="flex flex-col items-center justify-center h-full text-slate-500 text-sm gap-2">
                <Play className="w-8 h-8 text-slate-700" />
                <p>Run your SQL query above to test against the level requirements.</p>
              </div>
            )}

            {/* Success Banner with Points Breakdown */}
            {success && evalData && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 md:p-5 rounded-2xl space-y-3">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-emerald-400 text-lg">
                        Level {evalData.levelNumber} Conquered!
                      </h4>
                      <p className="text-xs text-emerald-400/80">
                        {evalData.isFirstSolve 
                          ? `Congratulations! You unlocked points for this level.` 
                          : `Level replay completed successfully!`}
                      </p>
                    </div>
                  </div>

                  {/* Points Badge */}
                  {evalData.pointsAwarded > 0 && (
                    <div className="bg-slate-950/80 border border-emerald-500/30 px-3 py-1.5 rounded-xl flex items-center gap-2">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      <span className="font-bold text-amber-400 text-sm">+{evalData.pointsAwarded} XP Points</span>
                    </div>
                  )}
                </div>

                {/* Score Breakdown details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-emerald-500/20 text-xs">
                  <div className="bg-slate-950/40 p-2 rounded-lg">
                    <span className="text-slate-400">Base Points:</span>{' '}
                    <span className="font-bold text-slate-200">{evalData.basePoints}</span>
                  </div>
                  <div className="bg-slate-950/40 p-2 rounded-lg">
                    <span className="text-slate-400">Difficulty:</span>{' '}
                    <span className="font-bold text-slate-200">x{evalData.difficultyMultiplier}</span>
                  </div>
                  <div className="bg-slate-950/40 p-2 rounded-lg">
                    <span className="text-slate-400">Speed Bonus:</span>{' '}
                    <span className="font-bold text-amber-400">+{evalData.speedBonus} pts</span>
                  </div>
                  <div className="bg-slate-950/40 p-2 rounded-lg">
                    <span className="text-slate-400">Exec Time:</span>{' '}
                    <span className="font-bold text-indigo-400">{evalData.executionTimeMs}ms</span>
                  </div>
                </div>

                {/* Next Level Action Button */}
                {currentLevelIndex < levelsList.length - 1 ? (
                  <div className="pt-2">
                    <button
                      onClick={handleNextLevel}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs md:text-sm font-semibold transition-all shadow-md shadow-emerald-600/30"
                    >
                      <span>Proceed to Level {levelsList[currentLevelIndex + 1]?.levelNumber}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="pt-1 text-xs text-emerald-300 font-semibold flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-yellow-400" />
                    <span>All levels of this riddle completed! You are an SQL Master.</span>
                  </div>
                )}
              </div>
            )}
            
            {/* Error Banner */}
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-2xl flex items-start gap-3 text-rose-400">
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-sm">Query Execution Mismatch</h4>
                  <p className="text-xs text-rose-400/80 leading-relaxed">{error}</p>
                </div>
              </div>
            )}

            {/* Output Table */}
            {output && Array.isArray(output) && output.length > 0 && (
              <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-950 shadow-xl">
                <div className="overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 border-b border-slate-800">
                      <tr>
                        {Object.keys(output[0]).map(k => (
                          <th key={k} className="px-4 py-2.5 font-semibold text-slate-300 whitespace-nowrap">
                            {k}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {output.map((row, i) => (
                        <tr key={i} className="hover:bg-slate-900/50 transition-colors">
                          {Object.values(row).map((val, j) => (
                            <td key={j} className="px-4 py-2.5 text-slate-400 whitespace-nowrap font-mono">
                              {val !== null ? val.toString() : <span className="text-slate-600 italic">NULL</span>}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {output && Array.isArray(output) && output.length === 0 && (
              <div className="text-center p-6 border border-slate-800/60 rounded-2xl bg-slate-950/40 text-xs text-slate-500">
                Query executed successfully, but returned 0 rows.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
