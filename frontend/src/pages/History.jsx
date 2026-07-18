import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { FileCode, Calendar, ShieldAlert, Award, FileSpreadsheet, ArrowRight, Search, RefreshCw } from 'lucide-react';

export default function History() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filtering states
  const [searchQuery, setSearchQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getReviews();
      setReviews(data);
    } catch (err) {
      setError(err.message || 'Failed to retrieve review history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const getScoreBadgeClass = (score) => {
    if (score >= 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (score >= 50) return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    return 'text-red-400 bg-red-500/10 border-red-500/20';
  };

  const formatDate = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredReviews = reviews.filter(rev => {
    const matchesSearch = (rev.filename || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          rev.language.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLang = langFilter === 'all' || rev.language.toLowerCase() === langFilter.toLowerCase();
    return matchesSearch && matchesLang;
  });

  const uniqueLanguages = Array.from(new Set(reviews.map(r => r.language.toLowerCase())));

  return (
    <div className="space-y-8">
      {/* Title block */}
      <div className="flex justify-between items-end">
        <div>
          <div className="flex items-center space-x-2 text-purple-400 text-sm font-semibold tracking-wider uppercase mb-1">
            <Award size={16} />
            <span>Review Database</span>
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white">Review History</h2>
          <p className="text-slate-400 text-sm mt-1">
            Browse and reopen reports of all past code reviews.
          </p>
        </div>
        <button
          onClick={fetchHistory}
          disabled={loading}
          className="flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold px-4 py-2 rounded-xl text-slate-300 hover:text-white transition-all cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start space-x-2">
          <ShieldAlert size={20} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and Search controls */}
      {!loading && reviews.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4 bg-slate-950/40 p-4 rounded-xl border border-slate-900">
          <div className="relative flex-grow">
            <Search className="absolute left-3.5 top-3 text-slate-500" size={16} />
            <input
              type="text"
              placeholder="Search by filename or language..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-900/60 border border-slate-800 rounded-xl focus:border-purple-500 focus:ring-1 focus:ring-purple-500 text-sm outline-none text-white transition-all"
            />
          </div>
          
          <div className="flex items-center space-x-2 shrink-0">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Language:</span>
            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl text-xs font-medium px-4 py-2 text-white outline-none cursor-pointer"
            >
              <option value="all">All Languages</option>
              {uniqueLanguages.map(lang => (
                <option key={lang} value={lang}>
                  {lang.charAt(0).toUpperCase() + lang.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Content views */}
      {loading ? (
        <div className="glass-panel py-20 rounded-2xl flex flex-col justify-center items-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500"></div>
          <p className="mt-4 text-slate-400 text-sm font-medium">Fetching history...</p>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="glass-panel py-16 rounded-2xl text-center flex flex-col items-center justify-center border-slate-900">
          <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-850 text-slate-500 mb-4">
            <FileSpreadsheet size={36} />
          </div>
          <h3 className="text-lg font-semibold text-white">No reviews found</h3>
          <p className="text-slate-400 text-sm max-w-md mt-1.5 px-4">
            {reviews.length === 0 
              ? "You haven't run any code reviews yet. Run your first review to see it listed here." 
              : "No reviews match your filters. Try adjusting your query."}
          </p>
          {reviews.length === 0 && (
            <Link
              to="/"
              className="glow-gradient text-white text-xs font-semibold px-6 py-2.5 rounded-xl shadow-lg shadow-purple-500/20 hover:opacity-90 active:scale-[0.98] transition-all flex items-center space-x-1.5 mt-6"
            >
              <span>Submit Code</span>
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
      ) : (
        <div className="glass-panel rounded-2xl overflow-hidden border-slate-850 shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950/70 border-b border-slate-850 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <th className="px-6 py-4">Submission</th>
                  <th className="px-6 py-4">Language</th>
                  <th className="px-6 py-4">Date Reviewed</th>
                  <th className="px-6 py-4 text-center">Issues</th>
                  <th className="px-6 py-4 text-center">Quality Score</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850/60">
                {filteredReviews.map((rev) => (
                  <tr 
                    key={rev.id}
                    className="hover:bg-slate-900/40 transition-colors group cursor-pointer"
                  >
                    <td className="px-6 py-4">
                      <Link to={`/reviews/${rev.id}`} className="block">
                        <div className="flex items-center space-x-3">
                          <div className="bg-slate-900 p-2 rounded-lg text-slate-400 border border-slate-800">
                            <FileCode size={16} />
                          </div>
                          <div>
                            <span className="font-semibold text-slate-200 block text-sm group-hover:text-purple-400 transition-colors">
                              {rev.filename || `Snippet #${rev.id}`}
                            </span>
                            <span className="text-slate-500 text-xs mt-0.5 block">
                              Source: {rev.source_type === 'upload' ? 'File upload' : 'Editor copy-paste'}
                            </span>
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-300 capitalize">
                      {rev.language}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">
                      <div className="flex items-center space-x-2">
                        <Calendar size={14} className="text-slate-500" />
                        <span>{formatDate(rev.created_at)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center justify-center font-bold text-xs px-2.5 py-0.5 rounded-full ${
                        rev.issue_count > 0 
                          ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' 
                          : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}>
                        {rev.issue_count} {rev.issue_count === 1 ? 'issue' : 'issues'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex items-center font-bold text-xs px-3 py-1 rounded-lg border ${getScoreBadgeClass(rev.score)}`}>
                        {rev.score} / 100
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link 
                        to={`/reviews/${rev.id}`}
                        className="inline-flex items-center space-x-1 text-slate-400 hover:text-purple-400 text-xs font-semibold transition-all"
                      >
                        <span>Open Report</span>
                        <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
