import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Database, Swords, Trophy, LogOut, Code, User } from 'lucide-react';

export default function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');
  
  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  // Do not show navbar on login/register pages
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  // Also maybe don't show full navbar on Arena to save space, but let's keep a simplified one
  const isArena = location.pathname.startsWith('/arena');

  if (isAuthPage) {
    return <div className="min-h-screen bg-slate-950 text-slate-200">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans selection:bg-indigo-500/30">
      <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2 group">
            <div className="bg-indigo-500/10 p-2 rounded-lg group-hover:bg-indigo-500/20 transition-colors">
              <Database className="w-6 h-6 text-indigo-400" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              SQL Quest
            </span>
          </Link>
          
          <nav className="flex items-center gap-6">
            {token && (
              <>
                <Link to="/dashboard" className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-indigo-300 ${location.pathname === '/dashboard' ? 'text-indigo-400' : 'text-slate-400'}`}>
                  <Swords className="w-4 h-4" />
                  Arena
                </Link>
                <Link to="/leaderboard" className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-indigo-300 ${location.pathname === '/leaderboard' ? 'text-indigo-400' : 'text-slate-400'}`}>
                  <Trophy className="w-4 h-4" />
                  Leaderboard
                </Link>
                <Link to="/creator" className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-indigo-300 ${location.pathname === '/creator' ? 'text-indigo-400' : 'text-slate-400'}`}>
                  <Code className="w-4 h-4" />
                  Studio
                </Link>
                <Link to="/profile" className={`flex items-center gap-2 text-sm font-medium transition-colors hover:text-indigo-300 ${location.pathname === '/profile' ? 'text-indigo-400' : 'text-slate-400'}`}>
                  <User className="w-4 h-4" />
                  Profile
                </Link>
                <div className="h-4 w-px bg-slate-800 mx-2"></div>
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 text-sm font-medium text-slate-400 hover:text-red-400 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </>
            )}
            {!token && (
              <Link to="/login" className="flex items-center gap-2 text-sm font-medium text-indigo-400 hover:text-indigo-300">
                <User className="w-4 h-4" />
                Login
              </Link>
            )}
          </nav>
        </div>
      </header>
      
      <main className={`flex-1 flex flex-col ${isArena ? '' : 'max-w-7xl mx-auto w-full p-4 md:p-8'}`}>
        {children}
      </main>
    </div>
  );
}
