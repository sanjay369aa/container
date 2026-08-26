import React, { useState } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  Download, 
  Code2, 
  FileCode, 
  Terminal, 
  ExternalLink,
  BookOpen
} from 'lucide-react';
import {
  PYTHON_APP_PY,
  PYTHON_REQUIREMENTS_TXT,
  PYTHON_TEMPLATES_INDEX_HTML,
  PYTHON_STATIC_STYLE_CSS,
  PYTHON_STATIC_SCRIPT_JS
} from '../data/pythonExportCode';

interface CodeViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CodeViewerModal: React.FC<CodeViewerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'app.py' | 'index.html' | 'style.css' | 'script.js' | 'requirements.txt' | 'guide'>('app.py');
  const [copied, setCopied] = useState<boolean>(false);

  if (!isOpen) return null;

  const getCodeContent = () => {
    switch (activeTab) {
      case 'app.py':
        return PYTHON_APP_PY;
      case 'index.html':
        return PYTHON_TEMPLATES_INDEX_HTML;
      case 'style.css':
        return PYTHON_STATIC_STYLE_CSS;
      case 'script.js':
        return PYTHON_STATIC_SCRIPT_JS;
      case 'requirements.txt':
        return PYTHON_REQUIREMENTS_TXT;
      default:
        return '';
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getCodeContent());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-5xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white flex items-center gap-2">
                Python Flask Project Code Export
                <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider">
                  Ready to run in VS Code
                </span>
              </h3>
              <p className="text-[10px] text-slate-500">
                Complete backend, routes, HTML/CSS/JS frontend files for college project evaluation
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-4 py-2 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'app.py', label: 'app.py' },
              { id: 'index.html', label: 'templates/index.html' },
              { id: 'style.css', label: 'static/style.css' },
              { id: 'script.js', label: 'static/script.js' },
              { id: 'requirements.txt', label: 'requirements.txt' },
              { id: 'guide', label: 'VS Code Setup Guide' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors ${
                  activeTab === tab.id
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab !== 'guide' && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold uppercase flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>

              <button
                onClick={() => downloadFile(activeTab, getCodeContent())}
                className="px-2.5 py-1 rounded bg-cyan-600/20 hover:bg-cyan-600 text-cyan-300 hover:text-white border border-cyan-500/30 text-[10px] font-bold uppercase flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3 h-3" />
                <span>Download</span>
              </button>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto flex-1 bg-slate-950 font-mono text-xs text-slate-300">
          {activeTab === 'guide' ? (
            <div className="space-y-4 font-sans">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <h4 className="text-xs font-bold text-white mb-1 flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                  How to Run Locally in VS Code with Python
                </h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Follow these 4 simple steps to run the complete project on your computer:
                </p>
              </div>

              <div className="space-y-3 text-xs text-slate-300">
                {/* Step 1 */}
                <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1.5">
                  <strong className="text-xs font-bold text-cyan-400 block">Step 1: Create Project Folder Structure</strong>
                  <pre className="p-2 rounded bg-slate-950 text-[10px] font-mono text-emerald-400">
{`ContainerVirtualizationWeb/
├── app.py
├── requirements.txt
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── script.js`}
                  </pre>
                </div>

                {/* Step 2 */}
                <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1.5">
                  <strong className="text-xs font-bold text-cyan-400 block">Step 2: Install Dependencies</strong>
                  <p className="text-[11px] text-slate-400">Open Terminal in VS Code (<kbd className="bg-slate-800 px-1 py-0.5 rounded text-[10px]">Ctrl + `</kbd>) and run:</p>
                  <pre className="p-2 rounded bg-slate-950 text-[10px] font-mono text-cyan-300">
pip install -r requirements.txt
                  </pre>
                </div>

                {/* Step 3 */}
                <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1.5">
                  <strong className="text-xs font-bold text-cyan-400 block">Step 3: Run the Application</strong>
                  <pre className="p-2 rounded bg-slate-950 text-[10px] font-mono text-amber-300">
python app.py
                  </pre>
                </div>

                {/* Step 4 */}
                <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 space-y-1.5">
                  <strong className="text-xs font-bold text-cyan-400 block">Step 4: Open in Web Browser</strong>
                  <p className="text-[11px] text-slate-400">Navigate to:</p>
                  <a
                    href="http://127.0.0.1:5000"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-400 underline font-mono text-xs"
                  >
                    http://127.0.0.1:5000 <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <pre className="overflow-x-auto leading-relaxed text-[11px]">
              <code>{getCodeContent()}</code>
            </pre>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between text-[11px] text-slate-400">
          <span>Operating Systems Virtualization Platform &bull; Academic Simulator</span>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-bold uppercase transition-colors"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
};
