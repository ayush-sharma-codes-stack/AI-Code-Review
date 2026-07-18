import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { api } from './api';
import Auth from './pages/Auth';
import SubmitReview from './pages/SubmitReview';
import History from './pages/History';
import Dashboard from './pages/Dashboard';
import { LogOut, Code2, History as HistoryIcon, PlusCircle, Terminal, User } from 'lucide-react';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/auth" replace />;
  }
  return children;
}

function Navigation() {
  const navigate = useNavigate();
  const user = api.getUser();

  const handleLogout = () => {
    api.logout();
    navigate('/auth');
  };

  return (
    <nav className="glass-panel border-b border-slate-800 sticky top-0 z-50 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand */}
        <Link to="/" className="flex items-center space-x-2 text-xl font-bold tracking-tight">
          <div className="bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 p-2 rounded-lg text-white">
            <Code2 size={20} />
          </div>
          <span className="bg-gradient-to-r from-white via-indigo-200 to-purple-300 bg-clip-text text-transparent">
            AI Code Reviewer
          </span>
        </Link>

        {/* Links */}
        <div className="flex items-center space-x-6">
          <Link
            to="/"
            className="flex items-center space-x-1.5 text-sm font-medium text-slate-300 hover:text-purple-400 transition-colors"
          >
            <PlusCircle size={16} />
            <span>New Review</span>
          </Link>
          <Link
            to="/reviews"
            className="flex items-center space-x-1.5 text-sm font-medium text-slate-300 hover:text-purple-400 transition-colors"
          >
            <HistoryIcon size={16} />
            <span>History</span>
          </Link>
        </div>

        {/* User Info / Logout */}
        {user && (
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-slate-900/60 px-3 py-1.5 rounded-full border border-slate-800">
              <User size={14} className="text-purple-400" />
              <span className="text-xs font-semibold text-slate-300">{user.name}</span>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center space-x-1 text-xs font-semibold text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-3 py-1.5 rounded-lg border border-red-500/20 transition-all cursor-pointer"
            >
              <LogOut size={14} />
              <span>Log out</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}

export default function App() {
  const [sessionChecked, setSessionChecked] = useState(false);

  useEffect(() => {
    // Check if token exists and verify
    const checkSession = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          await api.getCurrentUser();
        } catch (err) {
          console.warn('Session check failed, logging out.');
          api.logout();
        }
      }
      setSessionChecked(true);
    };

    checkSession();
  }, []);

  if (!sessionChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#080c14]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto"></div>
          <p className="mt-4 text-slate-400 text-sm font-medium">Restoring review session...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col font-sans">
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <div className="flex flex-col min-h-screen">
                  <Navigation />
                  <main className="flex-grow max-w-7xl w-full mx-auto p-6 md:p-8">
                    <Routes>
                      <Route path="/" element={<SubmitReview />} />
                      <Route path="/reviews" element={<History />} />
                      <Route path="/reviews/:id" element={<Dashboard />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </main>
                  <footer className="py-6 border-t border-slate-900 bg-slate-950/20 text-center text-xs text-slate-500">
                    <p>© 2026 AI Code Review Assistant. Powered by Claude 3.5 Sonnet & ESLint/Pylint.</p>
                  </footer>
                </div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  );
}
