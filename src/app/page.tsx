"use client";

import { useState, useRef, useCallback } from "react";
import { Regex, Copy, Check, RotateCcw, Sparkles, Search, BarChart3, Zap, Wand2 } from "lucide-react";

interface ProcessedData {
  isValid: boolean; matchCount: number; groupCount: number; flags: string;
  hasAnchors: boolean; hasQuantifiers: boolean; hasGroups: boolean;
  hasLookahead: boolean; hasLookbehind: boolean; hasCharacterClass: boolean;
  complexity: string; matches: string[]; testText: string;
}

const SAMPLE_REGEX = "^\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b$";
const SAMPLE_TEXT = `Contact us at support@example.com or sales@company.org
Invalid: not-an-email, @missing.com, user@.com
Valid: user123@test.co.uk, hello.world@domain.info`;

export default function Home() {
  const [pattern, setPattern] = useState("");
  const [testText, setTestText] = useState("");
  const [processed, setProcessed] = useState<ProcessedData | null>(null);
  const [aiResult, setAiResult] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [description, setDescription] = useState("");
  const [activeTab, setActiveTab] = useState<"test" | "generate">("test");

  const handleTest = useCallback(async () => {
    if (!pattern.trim()) return;
    setIsProcessing(true);
    try {
      const res = await fetch("/api/process", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input: pattern, testText }) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setProcessed(data.processed);
      setActiveTab("test");
    } catch (err) { console.error(err); }
    finally { setIsProcessing(false); }
  }, [pattern, testText]);

  const handleGenerate = useCallback(async () => {
    if (!description.trim()) return;
    setIsGenerating(true);
    setAiResult("");
    setActiveTab("generate");
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input: description }) });
      if (!res.ok) { const e = await res.json(); throw new Error(e.error); }
      const reader = res.body?.getReader();
      if (!reader) return;
      const decoder = new TextDecoder();
      let full = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        full += decoder.decode(value, { stream: true });
        setAiResult(full);
      }
    } catch (err) { setAiResult(`Error: ${err instanceof Error ? err.message : "Failed"}`); }
    finally { setIsGenerating(false); }
  }, [description]);

  const handleCopy = () => { navigator.clipboard.writeText(pattern); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const loadSample = () => { setPattern(SAMPLE_REGEX); setTestText(SAMPLE_TEXT); setProcessed(null); };

  const highlightMatches = (text: string, matches: string[]) => {
    if (!matches.length) return text;
    let result = text;
    for (const m of matches) {
      result = result.replace(new RegExp(m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), `<mark class="bg-yellow-500/30 text-yellow-300 px-0.5 rounded">${m}</mark>`);
    }
    return result;
  };

  const renderMarkdown = (text: string) => {
    let html = text
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
      .replace(/^- (.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`)
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br/>');
    return `<p>${html}</p>`;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800/60 bg-[#0d1117]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center">
              <Search size={16} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white tracking-tight">RegexForge</h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest">AI Regex Builder & Tester</p>
            </div>
          </div>
          <span className="text-xs font-semibold bg-gradient-to-r from-rose-400 to-pink-400 bg-clip-text text-transparent">MiMo v2.5 Pro</span>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6">
        {/* AI Generator */}
        <div className="metric-card mb-6 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Wand2 size={14} className="text-rose-400" />
            <span className="text-xs font-medium text-rose-400">AI Regex Generator</span>
            <span className="text-[10px] text-slate-600">— Describe in plain English</span>
          </div>
          <div className="flex gap-2">
            <input className="flex-1 bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-rose-500 transition-colors"
              placeholder="e.g., Match email addresses, validate phone numbers, extract URLs..."
              value={description} onChange={(e) => setDescription(e.target.value)} />
            <button onClick={handleGenerate} disabled={!description.trim() || isGenerating}
              className="flex items-center gap-2 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 text-white font-medium py-2 px-4 rounded-lg text-sm transition-all">
              {isGenerating ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Sparkles size={14} />}
              {isGenerating ? "Generating..." : "Generate"}
            </button>
          </div>
        </div>

        {/* Regex Input + Test */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-400">Regex Pattern</span>
              <div className="flex items-center gap-1">
                <button onClick={loadSample} className="text-xs text-slate-500 hover:text-slate-300 px-2 py-1 rounded transition-colors">Sample</button>
                <button onClick={handleCopy} className="text-slate-500 hover:text-slate-300 p-1 transition-colors">
                  {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                </button>
              </div>
            </div>
            <input className="code-area w-full font-mono text-sm" value={pattern} onChange={(e) => setPattern(e.target.value)}
              placeholder="Enter regex pattern..." />
            <div className="mt-2 mb-2">
              <span className="text-xs font-medium text-slate-400">Test Text</span>
              <textarea className="code-area mt-1" value={testText} onChange={(e) => setTestText(e.target.value)}
                placeholder="Paste test text here..." rows={4} />
            </div>
            <button onClick={handleTest} disabled={!pattern.trim() || isProcessing}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-all">
              {isProcessing ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Zap size={14} />}
              {isProcessing ? "Testing..." : "Test Regex"}
            </button>
          </div>

          {processed && (
            <div className="animate-fade-in">
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 size={14} className="text-slate-500" />
                <span className="text-xs font-medium text-slate-400">Results</span>
              </div>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="metric-card">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Status</div>
                  <span className={`text-sm font-bold ${processed.isValid ? "text-emerald-400" : "text-red-400"}`}>
                    {processed.isValid ? "✓ Valid" : "✗ Invalid"}
                  </span>
                </div>
                <div className="metric-card">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Matches</div>
                  <span className="text-sm text-slate-200">{processed.matchCount}</span>
                </div>
                <div className="metric-card">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Groups</div>
                  <span className="text-sm text-slate-200">{processed.groupCount}</span>
                </div>
                <div className="metric-card">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">Complexity</div>
                  <span className={`text-sm font-bold ${processed.complexity === "advanced" ? "text-red-400" : processed.complexity === "medium" ? "text-amber-400" : "text-emerald-400"}`}>{processed.complexity}</span>
                </div>
              </div>
              {processed.matches.length > 0 && (
                <div className="metric-card">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-2">Found Matches</div>
                  <div className="space-y-1">
                    {processed.matches.map((m, i) => (
                      <code key={i} className="block text-xs bg-yellow-500/10 text-yellow-300 px-2 py-1 rounded">{m}</code>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* AI Generated Result */}
        {(aiResult || isGenerating) && (
          <div className="animate-fade-in">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={14} className="text-rose-400" />
              <span className="text-xs font-medium text-rose-400">AI Generated Regex</span>
            </div>
            <div className="result-panel" style={{ minHeight: 200 }}>
              {isGenerating && !aiResult && (
                <div className="flex items-center gap-2 text-rose-400">
                  <div className="w-4 h-4 border-2 border-rose-400/30 border-t-rose-400 rounded-full animate-spin" />
                  <span className="text-sm">MiMo is generating regex...</span>
                </div>
              )}
              {aiResult && <div className="analysis-content" dangerouslySetInnerHTML={{ __html: renderMarkdown(aiResult) }} />}
              {isGenerating && aiResult && <span className="cursor-blink" />}
            </div>
          </div>
        )}

        {!processed && !aiResult && !isProcessing && !isGenerating && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500/20 to-pink-500/20 flex items-center justify-center mb-4 pulse-glow">
              <Search size={28} className="text-rose-400" />
            </div>
            <h2 className="text-lg font-bold text-slate-300 mb-2">Build & test regex patterns</h2>
            <p className="text-sm text-slate-500 max-w-md mb-4">
              Describe what you want to match in plain English, or paste a regex to test against sample text.
            </p>
            <button onClick={loadSample} className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-slate-200 px-4 py-2 rounded-lg border border-slate-700 transition-colors flex items-center gap-2">
              <Zap size={12} /> Load Sample
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800/60 py-3 text-center">
        <p className="text-[10px] text-slate-600">RegexForge — Built with Next.js 15, TypeScript & MiMo v2.5 Pro</p>
      </footer>
    </div>
  );
}
