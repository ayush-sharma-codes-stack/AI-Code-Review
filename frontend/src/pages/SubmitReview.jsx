import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import { api } from '../api';
import { Upload, Code2, FileCode, CheckCircle, ShieldAlert, ArrowRight, Sparkles } from 'lucide-react';

const LANGUAGES = [
  { name: 'JavaScript', value: 'javascript', ext: '.js' },
  { name: 'TypeScript', value: 'typescript', ext: '.ts' },
  { name: 'Python', value: 'python', ext: '.py' },
  { name: 'Java', value: 'java', ext: '.java' },
  { name: 'C++', value: 'cpp', ext: '.cpp' },
  { name: 'HTML', value: 'html', ext: '.html' },
  { name: 'CSS', value: 'css', ext: '.css' },
  { name: 'JSON', value: 'json', ext: '.json' }
];

export default function SubmitReview() {
  const [activeTab, setActiveTab] = useState('paste'); // 'paste' | 'upload'
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('// Paste or write your code here...\nfunction calculateSum(a, b) {\n  const result = a + b;\n  return result;\n}\n');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  // Progress labels for pipeline simulation
  const pipelineSteps = [
    "Reading code submission...",
    "Running static linter (ESLint/Pylint)...",
    "Sending to Claude 3.5 for AI Review...",
    "Storing issues and scores...",
    "Generating visualization dashboard..."
  ];

  // Pipeline loader simulation
  useEffect(() => {
    let interval = null;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStep((prev) => {
          if (prev < pipelineSteps.length - 1) {
            return prev + 1;
          }
          return prev;
        });
      }, 2200);
    } else {
      setLoadingStep(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleFileRead = (file) => {
    if (!file) return;
    
    const extension = '.' + file.name.split('.').pop().toLowerCase();
    const matchedLang = LANGUAGES.find(l => l.ext === extension);
    if (matchedLang) {
      setLanguage(matchedLang.value);
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target.result;
      setCode(content);
      setFile(file);
      setError('');
    };
    reader.onerror = () => {
      setError('Error reading local file.');
    };
    reader.readAsText(file);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileRead(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileRead(e.target.files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  const handleSubmit = async () => {
    setError('');
    if (!code || code.trim() === '') {
      setError('Please provide a code snippet or upload a file.');
      return;
    }

    setLoading(true);
    try {
      const source_type = activeTab === 'upload' ? 'upload' : 'paste';
      const filename = activeTab === 'upload' && file ? file.name : null;

      const review = await api.submitReview(code, language, source_type, filename);
      navigate(`/reviews/${review.id}`);
    } catch (err) {
      setError(err.message || 'Error occurred while processing code review.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 relative">
      {/* Title section */}
      <div>
        <div className="flex items-center space-x-2 text-purple-400 text-sm font-semibold tracking-wider uppercase mb-1">
          <Sparkles size={16} />
          <span>Automated Pipeline</span>
        </div>
        <h2 className="text-3xl font-bold tracking-tight text-white">Start New Code Review</h2>
        <p className="text-slate-400 text-sm mt-1">
          Paste a raw snippet or upload a code file to perform dual-stage review (Linting + Generative AI feedback).
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-start space-x-2">
          <ShieldAlert size={20} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Setup Config Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Language and Submission Mode selection */}
        <div className="md:col-span-2 glass-panel p-6 rounded-2xl flex flex-col space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            {/* Tabs */}
            <div className="flex space-x-2 bg-slate-950 p-1 rounded-xl border border-slate-850">
              <button
                onClick={() => {
                  setActiveTab('paste');
                  setFile(null);
                }}
                className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === 'paste'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-500/10'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Code2 size={14} />
                <span>Code Editor</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab('upload');
                  setCode('');
                }}
                className={`flex items-center space-x-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                  activeTab === 'upload'
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-500/10'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Upload size={14} />
                <span>Upload File</span>
              </button>
            </div>

            {/* Language dropdown */}
            <div className="flex items-center space-x-2">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Language:</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-lg text-xs font-medium px-3 py-1.5 text-white outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 cursor-pointer"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Submission Input Box */}
          <div className="flex-grow min-h-[350px]">
            {activeTab === 'paste' ? (
              <div className="rounded-xl border border-slate-850 overflow-hidden h-[400px]">
                <Editor
                  height="100%"
                  language={language}
                  theme="vs-dark"
                  value={code}
                  onChange={(val) => setCode(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    fontFamily: "'JetBrains Mono', monospace",
                    automaticLayout: true,
                    tabSize: 2,
                    padding: { top: 12 },
                    lineHeight: 20
                  }}
                />
              </div>
            ) : (
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerFileSelect}
                className={`h-[400px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all ${
                  dragActive
                    ? 'border-purple-500 bg-purple-500/5'
                    : 'border-slate-800 bg-slate-950/20 hover:border-slate-700 hover:bg-slate-950/30'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                />
                
                {file ? (
                  <div className="text-center p-6 space-y-4">
                    <div className="inline-flex bg-purple-500/10 p-4 rounded-full text-purple-400 border border-purple-500/20">
                      <FileCode size={40} />
                    </div>
                    <div>
                      <h4 className="text-lg font-semibold text-white">{file.name}</h4>
                      <p className="text-slate-400 text-xs mt-1">{(file.size / 1024).toFixed(2)} KB • Detect: {language}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerFileSelect();
                      }}
                      className="text-xs text-purple-400 hover:text-purple-300 font-semibold underline underline-offset-4"
                    >
                      Choose a different file
                    </button>
                  </div>
                ) : (
                  <div className="text-center p-6 space-y-3">
                    <div className="inline-flex bg-slate-900 p-4 rounded-full text-slate-400 border border-slate-800">
                      <Upload size={32} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-200">Drag & drop your source code file here</p>
                      <p className="text-slate-500 text-xs mt-1">Or click to browse from explorer</p>
                    </div>
                    <p className="text-slate-600 text-xs">Supports .js, .ts, .py, .java, .cpp, etc.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Info Guide sidebar */}
        <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between border-slate-800">
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-white border-b border-slate-800 pb-3 flex items-center space-x-2">
              <Sparkles size={18} className="text-purple-400" />
              <span>Review Breakdown</span>
            </h3>
            
            <ul className="space-y-4 text-sm">
              <li className="flex items-start space-x-3">
                <div className="h-5 w-5 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-xs font-bold text-indigo-400 shrink-0 mt-0.5">1</div>
                <div>
                  <h4 className="font-semibold text-slate-200">Syntax Check</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Linter processes rules, parsing variables, scopes, and structures.</p>
                </div>
              </li>
              <li className="flex items-start space-x-3">
                <div className="h-5 w-5 rounded-full bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-xs font-bold text-purple-400 shrink-0 mt-0.5">2</div>
                <div>
                  <h4 className="font-semibold text-slate-200">AI Deep Dive</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Claude 3.5 reviews logic flows, bug vulnerabilities, and cognitive load.</p>
                </div>
              </li>
              <li className="flex items-start space-x-3">
                <div className="h-5 w-5 rounded-full bg-pink-500/10 border border-pink-500/20 flex items-center justify-center text-xs font-bold text-pink-400 shrink-0 mt-0.5">3</div>
                <div>
                  <h4 className="font-semibold text-slate-200">Code Optimization</h4>
                  <p className="text-xs text-slate-400 mt-0.5">Generates complexity analysis, naming conventions, and doc headers.</p>
                </div>
              </li>
            </ul>
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full glow-gradient text-white py-3.5 rounded-xl font-bold shadow-lg shadow-purple-500/20 hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center space-x-2 mt-8 md:mt-0 cursor-pointer"
          >
            <span>Run Pipeline</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-[#04060b]/90 backdrop-blur-md z-50 flex flex-col justify-center items-center px-4">
          <div className="w-full max-w-md text-center space-y-6">
            {/* Spinning icon */}
            <div className="relative inline-flex">
              <div className="h-20 w-20 border-4 border-indigo-500/20 border-t-purple-500 rounded-full animate-spin"></div>
              <Sparkles size={24} className="absolute inset-0 m-auto text-purple-400 animate-pulse" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white tracking-wide">Reviewing Codebase...</h3>
              <p className="text-slate-400 text-sm h-5 font-medium transition-all">
                {pipelineSteps[loadingStep]}
              </p>
            </div>

            {/* Simulated progress indicators */}
            <div className="flex justify-center space-x-2 pt-2">
              {pipelineSteps.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 w-8 rounded-full transition-all duration-505 ${
                    idx <= loadingStep ? 'bg-purple-500 shadow-md shadow-purple-500/50' : 'bg-slate-800'
                  }`}
                ></div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
