import { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config/api';
import { 
  User, Star, CheckCircle2, XCircle, Clock, Shield, Award, Edit3, 
  Mail, Calendar, Layers, Zap, X, Save, Sparkles, Image as ImageIcon 
} from 'lucide-react';

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
];

export default function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ fullName: '', email: '', bio: '', avatarUrl: '' });
  const [saveLoading, setSaveLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/api/users/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(res.data);
      setEditForm({
        fullName: res.data.fullName || '',
        email: res.data.email || '',
        bio: res.data.bio || '',
        avatarUrl: res.data.avatarUrl || ''
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setMessage('');
    try {
      const token = localStorage.getItem('token');
      const res = await axios.put(`${API_URL}/api/users/me`, editForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUser(prev => ({ ...prev, ...res.data }));
      setIsEditing(false);
      setMessage('Profile updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSaveLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
      </div>
    );
  }

  if (!user) {
    return <div className="text-center text-slate-400 py-12">Failed to load profile.</div>;
  }

  // Calculate detailed stats
  const totalAttempts = user.attempts.length;
  const successfulAttempts = user.attempts.filter(a => a.isSuccess).length;
  const successRate = totalAttempts > 0 ? Math.round((successfulAttempts / totalAttempts) * 100) : 0;
  
  // Unique solved riddles and levels
  const solvedRiddleIds = new Set(user.attempts.filter(a => a.isSuccess).map(a => a.riddleId));
  const questsCompleted = solvedRiddleIds.size;

  const solvedLevelsCount = new Set(
    user.attempts.filter(a => a.isSuccess).map(a => `${a.riddleId}-${a.level?.id || a.levelId || 1}`)
  ).size;

  const rank = user.rank || { title: 'Novice', badge: '🌱', tier: 'Novice' };

  return (
    <div className="w-full max-w-5xl mx-auto py-8 space-y-8">
      {message && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {/* Profile Card Header */}
      <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-[110px] pointer-events-none"></div>
        <div className="absolute bottom-0 left-1/3 w-60 h-60 bg-purple-500/10 rounded-full blur-[100px] pointer-events-none"></div>

        <div className="flex flex-col md:flex-row items-center md:items-start gap-8 relative z-10">
          {/* Avatar with Level Badge */}
          <div className="relative group">
            <div className="w-32 h-32 md:w-36 md:h-36 rounded-3xl overflow-hidden border-4 border-slate-700/80 bg-slate-800 shadow-xl relative">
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
              <div className={`w-full h-full items-center justify-center bg-slate-800 text-slate-400 ${user.avatarUrl ? 'hidden' : 'flex'}`}>
                <User className="w-16 h-16 text-slate-500" />
              </div>
            </div>

            {/* Rank Badge Indicator */}
            <div className="absolute -bottom-3 -right-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-bold px-3 py-1 rounded-full border-2 border-slate-900 shadow-lg flex items-center gap-1">
              <span>{rank.badge}</span>
              <span>{rank.title}</span>
            </div>
          </div>

          {/* User Details */}
          <div className="flex-1 text-center md:text-left space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl md:text-4xl font-bold text-slate-100 flex items-center justify-center md:justify-start gap-3">
                  <span>{user.fullName || user.username}</span>
                </h1>
                <div className="flex items-center justify-center md:justify-start gap-3 mt-1 text-slate-400 text-sm">
                  <span className="text-indigo-400 font-mono font-medium">@{user.username}</span>
                  <span>•</span>
                  <span className="capitalize">{user.role.toLowerCase()}</span>
                  {user.createdAt && (
                    <>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Joined {new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <button
                onClick={() => setIsEditing(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-medium rounded-xl transition-colors shadow-md"
              >
                <Edit3 className="w-4 h-4 text-indigo-400" />
                Edit Profile
              </button>
            </div>

            {/* Bio & Email */}
            <div className="space-y-1.5 pt-1">
              {user.bio ? (
                <p className="text-slate-300 text-sm leading-relaxed max-w-2xl italic">
                  "{user.bio}"
                </p>
              ) : (
                <p className="text-slate-500 text-sm italic">No bio provided yet.</p>
              )}
              {user.email && (
                <div className="flex items-center justify-center md:justify-start gap-1.5 text-xs text-slate-400">
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  <span>{user.email}</span>
                </div>
              )}
            </div>

            {/* Stats Cards Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-2xl flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-400/10 text-amber-400">
                  <Star className="w-5 h-5 fill-amber-400" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Score / XP</div>
                  <div className="text-lg font-bold text-amber-400">{user.xp} pts</div>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-2xl flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-400/10 text-indigo-400">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Levels Won</div>
                  <div className="text-lg font-bold text-indigo-300">{solvedLevelsCount}</div>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-2xl flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-400/10 text-emerald-400">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Quests Solved</div>
                  <div className="text-lg font-bold text-emerald-400">{questsCompleted}</div>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800/80 p-3 rounded-2xl flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-400/10 text-blue-400">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-slate-500 font-medium">Accuracy</div>
                  <div className="text-lg font-bold text-blue-400">{successRate}%</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 w-full max-w-lg shadow-2xl relative">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-indigo-400" /> Edit Profile Details
              </h3>
              <button 
                onClick={() => setIsEditing(false)}
                className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm(prev => ({ ...prev, fullName: e.target.value }))}
                  placeholder="e.g. Alex Morgan"
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="alex@example.com"
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Profile Photo URL
                </label>
                <input
                  type="url"
                  value={editForm.avatarUrl}
                  onChange={(e) => setEditForm(prev => ({ ...prev, avatarUrl: e.target.value }))}
                  placeholder="https://example.com/avatar.jpg"
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                />
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs text-slate-400">Presets:</span>
                  <div className="flex gap-1.5">
                    {AVATAR_PRESETS.map((url, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => setEditForm(prev => ({ ...prev, avatarUrl: url }))}
                        className={`w-6 h-6 rounded-full overflow-hidden border ${editForm.avatarUrl === url ? 'border-indigo-400 scale-110' : 'border-transparent'}`}
                      >
                        <img src={url} alt={`Preset ${i}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Bio
                </label>
                <textarea
                  rows="3"
                  value={editForm.bio}
                  onChange={(e) => setEditForm(prev => ({ ...prev, bio: e.target.value }))}
                  placeholder="Write a few lines about your SQL and database experience..."
                  className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-slate-200 text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-sm font-medium shadow-lg shadow-indigo-600/20 transition-all"
                >
                  <Save className="w-4 h-4" />
                  {saveLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recent Attempts Activity Log */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-slate-200">Quest Activity & History</h2>
          <span className="text-xs text-slate-500">{user.attempts.length} Total Runs</span>
        </div>

        <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          {user.attempts.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No quest attempts yet. Go to the Arena to start your SQL journey!
            </div>
          ) : (
            <ul className="divide-y divide-slate-800/50">
              {user.attempts.slice(0, 15).map(attempt => (
                <li key={attempt.id} className="p-4 hover:bg-slate-800/30 transition-colors flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`p-2 rounded-full flex-shrink-0 ${attempt.isSuccess ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'}`}>
                      {attempt.isSuccess ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-slate-200 font-medium text-base truncate">
                          {attempt.riddle?.title || 'Unknown Quest'}
                        </h4>
                        {attempt.level && (
                          <span className="text-xs px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-medium">
                            Level {attempt.level.levelNumber}
                          </span>
                        )}
                        {attempt.pointsAwarded > 0 && (
                          <span className="text-xs px-2 py-0.5 rounded-md bg-amber-400/10 text-amber-400 font-bold">
                            +{attempt.pointsAwarded} pts
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-1">
                        <span className={`px-2 py-0.5 rounded-full border ${
                          attempt.riddle?.difficulty === 'Beginner' ? 'border-emerald-500/20 text-emerald-400' :
                          attempt.riddle?.difficulty === 'Intermediate' ? 'border-amber-500/20 text-amber-400' :
                          'border-rose-500/20 text-rose-400'
                        }`}>
                          {attempt.riddle?.difficulty || 'Beginner'}
                        </span>
                        <span>•</span>
                        <span>{new Date(attempt.createdAt).toLocaleDateString()} at {new Date(attempt.createdAt).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-xs text-slate-400 flex-shrink-0">
                    <span>Exec: {attempt.executionTimeMs}ms</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
