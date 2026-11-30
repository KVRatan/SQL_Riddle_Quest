import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_URL } from '../config/api';
import { 
  Play, CheckCircle2, Star, Shield, ShieldAlert, Sparkles, Swords, 
  Layers, User as UserIcon, Award 
} from 'lucide-react';

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [riddles, setRiddles] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return navigate('/login');

    const fetchData = async () => {
      try {
        const userRes = await axios.get(`${API_URL}/api/users/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUser(userRes.data);

        const riddlesRes = await axios.get(`${API_URL}/api/riddles`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRiddles(riddlesRes.data);
      } catch (err) {
        console.error(err);
        localStorage.clear();
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [navigate]);

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  const solvedIds = new Set(user.attempts.filter(a => a.isSuccess).map(a => a.riddleId));
  const solvedLevelsCount = new Set(
    user.attempts.filter(a => a.isSuccess).map(a => `${a.riddleId}-${a.level?.id || a.levelId || 1}`)
  ).size;

  const rank = user.rank || { title: 'Novice', badge: '🌱' };

  const getDifficultyColor = (diff) => {
    switch (diff?.toLowerCase()) {
      case 'beginner': return 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20';
      case 'intermediate': return 'text-amber-400 bg-amber-400/10 border-amber-400/20';
      case 'advanced': return 'text-rose-400 bg-rose-400/10 border-rose-400/20';
      default: return 'text-slate-400 bg-slate-400/10 border-slate-400/20';
    }
  };

  const getDifficultyIcon = (diff) => {
    switch (diff?.toLowerCase()) {
      case 'beginner': return <Shield className="w-3 h-3 mr-1" />;
      case 'intermediate': return <ShieldAlert className="w-3 h-3 mr-1" />;
      case 'advanced': return <Swords className="w-3 h-3 mr-1" />;
      default: return <Sparkles className="w-3 h-3 mr-1" />;
    }
  };

  return (
    <div className="w-full space-y-8">
      {/* Hero Section */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 md:p-8 backdrop-blur-md relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Star className="w-64 h-64 text-amber-400" />
        </div>
        
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 relative z-10">
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl overflow-hidden bg-slate-800 border-2 border-slate-700 flex items-center justify-center shadow-lg flex-shrink-0">
            {user.avatarUrl ? (
              <img 
                src={user.avatarUrl} 
                alt={user.username} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'flex';
                }}
              />
            ) : null}
            <div className={`w-full h-full items-center justify-center text-slate-400 ${user.avatarUrl ? 'hidden' : 'flex'}`}>
              <UserIcon className="w-10 h-10" />
            </div>
          </div>

          <div className="flex-1 text-center md:text-left space-y-2">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="text-xs px-2.5 py-1 rounded-full bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 border border-indigo-500/30 font-semibold flex items-center gap-1.5">
                <span>{rank.badge}</span>
                <span>{rank.title}</span>
              </span>
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                {user.role}
              </span>
            </div>

            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-100">
              Welcome back,{' '}
              <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                {user.fullName || user.username}
              </span>
            </h1>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-5 pt-2 text-sm">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold bg-amber-400/10 px-3 py-1.5 rounded-xl border border-amber-400/20">
                <Star className="w-4 h-4 fill-amber-400" />
                <span>{user.xp} Score Points</span>
              </div>

              <div className="flex items-center gap-1.5 text-indigo-300 font-medium bg-indigo-500/10 px-3 py-1.5 rounded-xl border border-indigo-500/20">
                <Layers className="w-4 h-4" />
                <span>{solvedLevelsCount} Levels Completed</span>
              </div>

              <div className="flex items-center gap-1.5 text-emerald-400 font-medium bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
                <CheckCircle2 className="w-4 h-4" />
                <span>{solvedIds.size} Quests Solved</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Available Quests Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-200">Available Quests & Riddles</h2>
          <p className="text-slate-400 text-sm">Each riddle contains one or more challenging levels to solve</p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
          {riddles.length} Quests Total
        </span>
      </div>

      {/* Riddles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {riddles.map(r => {
          const isSolved = solvedIds.has(r.id);
          const hasRating = r.ratingCount > 0;

          return (
            <div 
              key={r.id} 
              className={`group relative bg-slate-900/40 backdrop-blur-sm p-6 rounded-3xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl flex flex-col ${
                isSolved 
                  ? 'border-emerald-500/30 hover:border-emerald-500/50 hover:shadow-emerald-500/10' 
                  : 'border-slate-800 hover:border-indigo-500/50 hover:shadow-indigo-500/10'
              }`}
            >
              {isSolved && (
                <div className="absolute top-5 right-5 text-emerald-400" title="Quest Solved">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              )}
              
              {/* Badges Row: Difficulty, Levels, Rating */}
              <div className="flex items-center gap-2 flex-wrap mb-4">
                <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getDifficultyColor(r.difficulty)}`}>
                  {getDifficultyIcon(r.difficulty)}
                  {r.difficulty}
                </div>

                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/10 border border-indigo-500/20 text-indigo-300">
                  <Layers className="w-3 h-3" />
                  <span>{r.levelCount || 1} {r.levelCount === 1 ? 'Level' : 'Levels'}</span>
                </div>

                {hasRating ? (
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-400/10 text-amber-400 border border-amber-400/20">
                    <Star className="w-3 h-3 fill-amber-400" />
                    <span>{r.averageRating}</span>
                    <span className="text-[10px] text-slate-400">({r.ratingCount})</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] text-slate-500 bg-slate-800/60">
                    <Star className="w-3 h-3" />
                    <span>Unrated</span>
                  </div>
                )}
              </div>

              <h3 className="text-xl font-bold text-slate-200 mb-2 group-hover:text-indigo-300 transition-colors">
                {r.title}
              </h3>
              
              <p className="text-slate-400 text-sm mb-6 line-clamp-3 leading-relaxed flex-1">
                {r.story}
              </p>

              {/* Creator footer & Action */}
              <div className="mt-auto pt-4 border-t border-slate-800/60 space-y-3">
                {r.creator && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>Created by:</span>
                    <span className="text-slate-400 font-medium">@{r.creator.username}</span>
                  </div>
                )}

                <Link 
                  to={`/arena/${r.id}`} 
                  className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium transition-all shadow-md ${
                    isSolved 
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' 
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'
                  }`}
                >
                  <Play className="w-4 h-4" />
                  {isSolved ? 'Replay Challenge' : 'Enter Arena'}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
