import { useEffect, useState } from 'react';
import axios from 'axios';
import { Trophy, Medal, Star, User, Layers, Search, Sparkles } from 'lucide-react';
import { API_URL } from '../config/api';

export default function Leaderboard() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API_URL}/api/users/leaderboard`)
      .then(res => setUsers(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    (u.fullName && u.fullName.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="w-full max-w-5xl mx-auto py-8 space-y-8">
      {/* Hero Header */}
      <div className="flex flex-col items-center mb-6 relative text-center">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-amber-500/15 rounded-full blur-[110px] pointer-events-none"></div>
        <div className="bg-amber-500/10 p-4 rounded-3xl mb-4 border border-amber-500/20 relative z-10 shadow-lg shadow-amber-500/5">
          <Trophy className="w-12 h-12 text-amber-400" />
        </div>
        <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-amber-200 via-amber-400 to-yellow-500 bg-clip-text text-transparent relative z-10">
          Hall of Fame
        </h1>
        <p className="text-slate-400 mt-2 relative z-10 text-sm md:text-base max-w-md">
          Top 25 Questers ranked by total points scored across all riddle challenges & speed bonuses
        </p>
      </div>

      {/* Search Bar */}
      <div className="flex items-center justify-between gap-4 max-w-md mx-auto">
        <div className="relative w-full">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Search players..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-900/60 border border-slate-800 rounded-xl text-slate-200 text-sm focus:ring-2 focus:ring-amber-400/50 outline-none backdrop-blur-md"
          />
        </div>
      </div>
      
      {/* Leaderboard Table Card */}
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-900/90 border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-4 px-6 w-20 text-center">Rank</th>
                <th className="py-4 px-6">Player</th>
                <th className="py-4 px-6 text-center hidden md:table-cell">Tier / Rank</th>
                <th className="py-4 px-6 text-center hidden sm:table-cell">Levels Conquered</th>
                <th className="py-4 px-6 text-right w-44">Score Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-12 text-center text-slate-500">
                    No players found matching your query.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u, i) => {
                  const rankPos = u.rankPosition || i + 1;
                  const isTop3 = rankPos <= 3;
                  const rankInfo = u.rank || { title: 'Novice', badge: '🌱' };

                  return (
                    <tr 
                      key={u.id} 
                      className={`hover:bg-slate-800/40 transition-colors ${
                        rankPos === 1 ? 'bg-amber-500/5' : rankPos === 2 ? 'bg-slate-400/5' : rankPos === 3 ? 'bg-amber-700/5' : ''
                      }`}
                    >
                      {/* Rank Position */}
                      <td className="py-4 px-6 text-center font-bold">
                        {rankPos === 1 ? (
                          <Medal className="w-7 h-7 text-yellow-400 mx-auto drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]" />
                        ) : rankPos === 2 ? (
                          <Medal className="w-7 h-7 text-slate-300 mx-auto drop-shadow-[0_0_6px_rgba(203,213,225,0.4)]" />
                        ) : rankPos === 3 ? (
                          <Medal className="w-7 h-7 text-amber-600 mx-auto drop-shadow-[0_0_6px_rgba(217,119,6,0.4)]" />
                        ) : (
                          <span className="text-slate-500 text-sm font-mono">#{rankPos}</span>
                        )}
                      </td>

                      {/* Player Avatar & Name */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-800 border border-slate-700/80 flex items-center justify-center flex-shrink-0">
                            {u.avatarUrl ? (
                              <img 
                                src={u.avatarUrl} 
                                alt={u.username} 
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextSibling.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div className={`w-full h-full items-center justify-center text-slate-400 ${u.avatarUrl ? 'hidden' : 'flex'}`}>
                              <User className="w-5 h-5" />
                            </div>
                          </div>

                          <div className="min-w-0">
                            <div className="font-semibold text-slate-200 text-base truncate flex items-center gap-2">
                              <span>{u.fullName || u.username}</span>
                              {rankPos <= 3 && (
                                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                              )}
                            </div>
                            <div className="text-xs text-slate-500 font-mono truncate">
                              @{u.username}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Rank Badge */}
                      <td className="py-4 px-6 text-center hidden md:table-cell">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300">
                          <span>{rankInfo.badge}</span>
                          <span>{rankInfo.title}</span>
                        </span>
                      </td>

                      {/* Solved Levels */}
                      <td className="py-4 px-6 text-center hidden sm:table-cell">
                        <div className="inline-flex items-center gap-1.5 text-xs text-slate-400 font-medium bg-slate-950/40 px-3 py-1 rounded-lg border border-slate-800">
                          <Layers className="w-3.5 h-3.5 text-indigo-400" />
                          <span>{u.solvedLevels || 0} levels</span>
                        </div>
                      </td>

                      {/* Score XP */}
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Star className={`w-4 h-4 ${isTop3 ? 'text-amber-400 fill-amber-400' : 'text-slate-500'}`} />
                          <span className={`font-bold font-mono text-base ${isTop3 ? 'text-amber-400' : 'text-slate-200'}`}>
                            {u.xp}
                          </span>
                          <span className="text-xs text-slate-500">XP</span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
