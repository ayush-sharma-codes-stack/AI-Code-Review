import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { api } from '../api';
import { 
  ArrowLeft, AlertTriangle, AlertCircle, Info, Sparkles, BookOpen, 
  Code, Copy, Check, CheckCircle2, SlidersHorizontal, Terminal 
} from 'lucide-react';

export default function Dashboard() {
  const { id } = useParams();
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Navigation tabs: 'code' | 'summary' | 'docs'
  const [activeTab, setActiveTab] = useState('code');
  
  // Filtering and selection states
  const [sevFilter, setSevFilter] = useState('all'); // 'all' | 'high' | 'medium' | 'low'
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'static' | 'ai'
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [copiedText, setCopiedText] = useState(false);

  // References for Monaco editor navigation
  const editorRef = useRef(null);
  const monacoRef = useRef(null);

  useEffect(() => {
    const fetchReviewDetail = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await api.getReviewDetail(id);
        setReview(data);
        
        // Auto-select first issue if available
        if (data.issues && data.issues.length > 0) {
          setSelectedIssue(data.issues[0]);
        }
      } catch (err) {
        setError(err.message || 'Failed to fetch review details.');
      } finally {
        setLoading(false);
      }
    };

    fetchReviewDetail();
  }, [id]);

  // Set inline editor markers when review and editor are loaded
  useEffect(() => {
    if (editorRef.current && monacoRef.current && review) {
      const monaco = monacoRef.current;
      const editor = editorRef.current;
      const model = editor.getModel();

      if (model) {
        const markers = review.issues.map(issue => {
          let severity = monaco.MarkerSeverity.Info;
          if (issue.severity === 'high') severity = monaco.MarkerSeverity.Error;
          else if (issue.severity === 'medium') severity = monaco.MarkerSeverity.Warning;

          return {
            startLineNumber: issue.line_number || 1,
            startColumn: 1,
            endLineNumber: issue.line_number || 1,
            endColumn: 100, // underline the whole line
            message: `[${issue.type.toUpperCase()}] ${issue.message}\nSuggestion: ${issue.suggestion || 'None'}`,
            severity
          };
        });

        monaco.editor.setModelMarkers(model, "review-assistant", markers);
      }
    }
  }, [review, editorRef.current, monacoRef.current]);

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
  };

  const handleIssueClick = (issue) => {
    setSelectedIssue(issue);
    if (editorRef.current) {
      editorRef.current.revealLineInCenter(issue.line_number);
      editorRef.current.setPosition({ lineNumber: issue.line_number, column: 1 });
      editorRef.current.focus();
    }
  };

  const handleCopySuggestion = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col justify-center items-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500"></div>
        <p className="mt-4 text-slate-400 text-sm font-medium">Analyzing review details...</p>
      </div>
    );
  }

  if (error || !review) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <div className="bg-red-500/10 p-4 rounded-full border border-red-500/20 inline-block text-red-400">
          <AlertTriangle size={32} />
        </div>
        <h3 className="text-xl font-bold text-white">Error Loading Review</h3>
        <p className="text-slate-400 text-sm">{error || 'Review could not be found or you do not have permission to view it.'}</p>
        <Link to="/reviews" className="text-sm font-semibold text-purple-400 hover:text-purple-300 underline underline-offset-4 flex items-center justify-center space-x-1">
          <ArrowLeft size={14} />
          <span>Back to History</span>
        </Link>
      </div>
    );
  }

  // Filter issues based on criteria
  const filteredIssues = review.issues.filter(issue => {
    const matchSev = sevFilter === 'all' || issue.severity === sevFilter;
    const matchType = typeFilter === 'all' || issue.type === typeFilter;
    return matchSev && matchType;
  });

  const highCount = review.issues.filter(i => i.severity === 'high').length;
  const medCount = review.issues.filter(i => i.severity === 'medium').length;
  const lowCount = review.issues.filter(i => i.severity === 'low').length;

  return (
    <div className="space-y-6">
      {/* Header breadcrumb */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-900 pb-4">
        <div className="flex items-center space-x-3">
          <Link 
            to="/reviews" 
            className="p-2 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h2 className="text-2xl font-bold text-white">{review.filename || `Snippet #${review.id}`}</h2>
            <p className="text-slate-400 text-xs mt-0.5 capitalize">
              Language: {review.language} • Type: {review.source_type === 'upload' ? 'File Upload' : 'Copy Paste'}
            </p>
          </div>
        </div>

        {/* Action Toggle Tabs */}
        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-850 self-start md:self-auto">
          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'code' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Code size={14} />
            <span>Code Review</span>
          </button>
          <button
            onClick={() => setActiveTab('summary')}
            className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'summary' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles size={14} />
            <span>AI Summary</span>
          </button>
          <button
            onClick={() => setActiveTab('docs')}
            className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'docs' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen size={14} />
            <span>Generated Docs</span>
          </button>
        </div>
      </div>

      {/* Summary Score cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Score Card */}
        <div className="glass-panel p-4 rounded-xl flex items-center space-x-4 border-slate-850">
          <div className="relative h-14 w-14 shrink-0 flex items-center justify-center">
            {/* SVG Progress Circle */}
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-slate-800"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className={review.score >= 80 ? "text-emerald-500" : review.score >= 50 ? "text-amber-500" : "text-red-500"}
                strokeWidth="3.5"
                strokeDasharray={`${review.score}, 100`}
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute text-sm font-extrabold text-white">{review.score}</span>
          </div>
          <div>
            <h4 className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Quality Score</h4>
            <p className="text-sm font-bold mt-0.5 text-white">
              {review.score >= 80 ? 'Excellent' : review.score >= 50 ? 'Average' : 'Needs Work'}
            </p>
          </div>
        </div>

        {/* High Severity Badge */}
        <div className="glass-panel p-4 rounded-xl flex items-center space-x-3 border-slate-850">
          <div className={`p-2.5 rounded-lg border ${
            highCount > 0 ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <AlertCircle size={20} />
          </div>
          <div>
            <h4 className="text-slate-500 text-xs font-semibold uppercase tracking-wider">High Issues</h4>
            <p className="text-lg font-extrabold mt-0.5 text-white">{highCount}</p>
          </div>
        </div>

        {/* Medium Severity Badge */}
        <div className="glass-panel p-4 rounded-xl flex items-center space-x-3 border-slate-850">
          <div className={`p-2.5 rounded-lg border ${
            medCount > 0 ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <AlertTriangle size={20} />
          </div>
          <div>
            <h4 className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Medium Issues</h4>
            <p className="text-lg font-extrabold mt-0.5 text-white">{medCount}</p>
          </div>
        </div>

        {/* Low Severity Badge */}
        <div className="glass-panel p-4 rounded-xl flex items-center space-x-3 border-slate-850">
          <div className={`p-2.5 rounded-lg border ${
            lowCount > 0 ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' : 'bg-slate-900 border-slate-800 text-slate-500'
          }`}>
            <Info size={20} />
          </div>
          <div>
            <h4 className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Low Issues</h4>
            <p className="text-lg font-extrabold mt-0.5 text-white">{lowCount}</p>
          </div>
        </div>
      </div>

      {/* Main content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side Tab Panels (Code / Summary / Docs) */}
        <div className="lg:col-span-2 space-y-4">
          
          {/* TAB 1: CODE REVIEW */}
          {activeTab === 'code' && (
            <div className="glass-panel rounded-2xl overflow-hidden border-slate-850 h-[500px]">
              <Editor
                height="100%"
                language={review.language}
                theme="vs-dark"
                value={review.code_snippet}
                onMount={handleEditorDidMount}
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  fontSize: 13,
                  fontFamily: "'JetBrains Mono', monospace",
                  automaticLayout: true,
                  lineNumbersMinChars: 3,
                  glyphMargin: true,
                  folding: true,
                  padding: { top: 12 },
                  lineHeight: 20
                }}
              />
            </div>
          )}

          {/* TAB 2: AI SUMMARY */}
          {activeTab === 'summary' && (
            <div className="glass-panel p-6 rounded-2xl border-slate-850 space-y-6">
              <div className="space-y-3">
                <h3 className="text-lg font-bold text-white flex items-center space-x-2 border-b border-slate-900 pb-3">
                  <Sparkles className="text-purple-400" size={20} />
                  <span>Review Summary</span>
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line bg-slate-950/40 p-4 rounded-xl border border-slate-900">
                  {review.ai_review_result?.summary || 'No review summary provided.'}
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-lg font-bold text-white flex items-center space-x-2 border-b border-slate-900 pb-3">
                  <Terminal className="text-purple-400" size={20} />
                  <span>Complexity Analysis</span>
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line bg-slate-950/40 p-4 rounded-xl border border-slate-900">
                  {review.ai_review_result?.complexity_notes || 'No complexity comments generated.'}
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: GENERATED DOCUMENTATION */}
          {activeTab === 'docs' && (
            <div className="glass-panel p-6 rounded-2xl border-slate-850 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-900 pb-3">
                <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                  <BookOpen className="text-purple-400" size={20} />
                  <span>Generated Documentation Block</span>
                </h3>
                
                <button
                  onClick={() => handleCopySuggestion(review.ai_review_result?.generated_documentation)}
                  className="flex items-center space-x-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-slate-800 transition-all cursor-pointer"
                >
                  {copiedText ? (
                    <>
                      <CheckCircle2 size={13} className="text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Copy Block</span>
                    </>
                  )}
                </button>
              </div>

              <div className="rounded-xl border border-slate-850 overflow-hidden bg-slate-950">
                <pre className="p-4 text-xs font-medium font-mono text-purple-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {review.ai_review_result?.generated_documentation || 'No documentation code block available.'}
                </pre>
              </div>
              <p className="text-xs text-slate-500">
                Tip: Place this generated docstring or documentation header at the top of your module or function for clean code style.
              </p>
            </div>
          )}
        </div>

        {/* Right Side - Issues Navigation Panel */}
        <div className="space-y-4 flex flex-col h-[500px]">
          
          {/* Issue Filters */}
          <div className="glass-panel p-4 rounded-2xl border-slate-850 shrink-0 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-900 pb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-1">
                <SlidersHorizontal size={12} />
                <span>Filters ({filteredIssues.length})</span>
              </span>
              
              <button 
                onClick={() => { setSevFilter('all'); setTypeFilter('all'); }}
                className="text-[10px] font-bold text-purple-400 hover:text-purple-300 transition-colors"
              >
                Clear
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {/* Severity filter */}
              <div>
                <label className="text-[10px] text-slate-500 font-semibold block mb-1">Severity</label>
                <select 
                  value={sevFilter} 
                  onChange={(e) => setSevFilter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1 px-2 text-slate-200 outline-none cursor-pointer"
                >
                  <option value="all">All Severities</option>
                  <option value="high">High Only</option>
                  <option value="medium">Medium Only</option>
                  <option value="low">Low Only</option>
                </select>
              </div>

              {/* Source/Type filter */}
              <div>
                <label className="text-[10px] text-slate-500 font-semibold block mb-1">Source</label>
                <select 
                  value={typeFilter} 
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1 px-2 text-slate-200 outline-none cursor-pointer"
                >
                  <option value="all">All Sources</option>
                  <option value="static">Linter Issues</option>
                  <option value="ai">AI Reviews</option>
                </select>
              </div>
            </div>
          </div>

          {/* Issues List */}
          <div className="glass-panel rounded-2xl border-slate-850 flex-grow overflow-y-auto p-2 space-y-1">
            {filteredIssues.length === 0 ? (
              <div className="py-12 text-center text-slate-500 space-y-2">
                <CheckCircle2 className="mx-auto text-emerald-500/40" size={28} />
                <p className="text-xs font-semibold">Zero issues matching filters!</p>
              </div>
            ) : (
              filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  onClick={() => handleIssueClick(issue)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start space-x-2.5 ${
                    selectedIssue?.id === issue.id
                      ? 'bg-purple-600/10 border-purple-500 shadow-md shadow-purple-500/5'
                      : 'bg-transparent border-transparent hover:bg-slate-900/30 hover:border-slate-900'
                  }`}
                >
                  {/* Severity Indicator Dot */}
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 mt-1.5 ${
                    issue.severity === 'high' ? 'bg-red-500' : issue.severity === 'medium' ? 'bg-amber-500' : 'bg-indigo-400'
                  }`} />
                  
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider capitalize">
                        {issue.type} • Line {issue.line_number}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 font-semibold truncate mt-0.5">
                      {issue.message}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Selected Issue Detail / Fix Suggester */}
      {selectedIssue && (
        <div className="glass-panel p-6 rounded-2xl border-slate-850 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-900 pb-3 gap-2">
            <div className="flex items-center space-x-2">
              <span className={`h-3.5 w-3.5 rounded-full ${
                selectedIssue.severity === 'high' ? 'bg-red-500' : selectedIssue.severity === 'medium' ? 'bg-amber-500' : 'bg-indigo-400'
              }`} />
              <h3 className="text-lg font-bold text-white">Line {selectedIssue.line_number}: Issue Details</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-400 uppercase tracking-wider">
                {selectedIssue.type}
              </span>
            </div>

            {selectedIssue.suggestion && (
              <button
                onClick={() => handleCopySuggestion(selectedIssue.suggestion)}
                className="flex items-center space-x-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-slate-800 transition-all cursor-pointer shrink-0"
              >
                {copiedText ? (
                  <>
                    <CheckCircle2 size={13} className="text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy Solution</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Description</h4>
              <p className="text-slate-300 text-sm mt-1 whitespace-pre-wrap leading-relaxed">
                {selectedIssue.message}
              </p>
            </div>

            {selectedIssue.suggestion ? (
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Suggested Resolution</h4>
                <div className="rounded-xl border border-slate-855 overflow-hidden bg-slate-950">
                  <pre className="p-4 text-xs font-medium font-mono text-purple-200 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                    {selectedIssue.suggestion}
                  </pre>
                </div>
              </div>
            ) : (
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Suggested Resolution</h4>
                <p className="text-slate-500 text-xs italic">No specific code suggestions provided for this issue.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
