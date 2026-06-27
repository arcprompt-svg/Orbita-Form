import { useState, useRef, useEffect, FormEvent } from "react";
import { AIChatMessage, AIDesignFeedback } from "../types";
import {
  Sparkles,
  Send,
  Cpu,
  ShieldCheck,
  AlertTriangle,
  Lightbulb,
  Gauge,
  Printer,
  ChevronRight,
  RefreshCw,
  HelpCircle
} from "lucide-react";

interface AIPanelProps {
  messages: AIChatMessage[];
  feedback: AIDesignFeedback | null;
  onSendPrompt: (promptText: string) => void;
  isGenerating: boolean;
  onApplySuggestedAction: (promptText: string) => void;
}

const PRESET_PROMPTS = [
  {
    label: "3D Print Optimization",
    prompt: "Increases the thickness for 3D printing.",
    description: "Thickens walls, cores and edges to maximize structural support."
  },
  {
    label: "Balance Proportions",
    prompt: "Adjust the proportions to be more balanced.",
    description: "Balances coordinates, centers weights, and stabilizes proportions."
  },
  {
    label: "Modern Industrial Look",
    prompt: "Make it look a little more modern.",
    description: "Switches to premium matte colors, increases metalness, and adds bevels."
  }
];

export default function AIPanel({
  messages,
  feedback,
  onSendPrompt,
  isGenerating,
  onApplySuggestedAction,
}: AIPanelProps) {
  const [inputText, setInputText] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isGenerating]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isGenerating) return;
    onSendPrompt(inputText.trim());
    setInputText("");
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 border-l border-slate-900 w-96 select-none">
      {/* Panel header */}
      <div className="p-5 border-b border-slate-900 flex items-center gap-2 bg-slate-950">
        <Sparkles className="w-5 h-5 text-blue-400 animate-pulse" />
        <div>
          <h2 className="text-white font-bold text-sm tracking-wide">AI DESIGN COMPANION</h2>
          <p className="text-[10px] text-slate-500 font-mono">INTELLIGENT STRUCTURAL MENTOR</p>
        </div>
      </div>

      {/* Tabs / Feedback analysis header */}
      {feedback && (
        <div className="p-4 bg-slate-900/40 border-b border-slate-900 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">
              Live Structural Analysis
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
              feedback.structuralValidity === "Excellent"
                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-900/50"
                : feedback.structuralValidity === "Good"
                ? "bg-blue-500/10 text-blue-400 border border-blue-900/50"
                : "bg-amber-500/10 text-amber-400 border border-amber-900/50"
            }`}>
              {feedback.structuralValidity}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {/* Proportion Score Meter */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] text-slate-400">Proportions:</span>
                <span className="text-xs font-bold text-white font-mono">{feedback.proportionScore}%</span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full transition-all duration-500"
                  style={{ width: `${feedback.proportionScore}%` }}
                />
              </div>
            </div>

            {/* Printability Checklist */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-center">
              <span className="text-[9px] text-slate-400 block uppercase">3D Print Stability</span>
              <p className="text-[11px] text-slate-200 font-medium truncate mt-0.5" title={feedback.printabilityFeedback}>
                {feedback.printabilityFeedback}
              </p>
            </div>
          </div>

          {/* AI Suggestions Bulletpoints */}
          {feedback.suggestions.length > 0 && (
            <div className="bg-slate-950/60 rounded-lg p-2.5 border border-slate-900 space-y-1">
              <span className="text-[9px] text-blue-400 font-bold tracking-wider uppercase flex items-center gap-1">
                <Lightbulb className="w-3 h-3 text-amber-400" />
                Mentor Advice
              </span>
              <ul className="text-[10px] text-slate-400 space-y-1 list-disc list-inside">
                {feedback.suggestions.map((suggestion, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {suggestion}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Chat Messages Log */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 bg-slate-950/30">
        {messages.length === 0 && (
          <div className="text-center py-8 px-4 flex flex-col items-center justify-center h-full">
            <div className="w-12 h-12 rounded-full bg-blue-950 border border-blue-900/50 flex items-center justify-center mb-3">
              <Cpu className="w-6 h-6 text-blue-400 animate-pulse" />
            </div>
            <h3 className="text-sm font-semibold text-slate-200 mb-1">No modifications requested yet</h3>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed mb-6">
              I am your human-centered CAD design mentor. Ask me to refine thickness, balance coordinates, or adjust aesthetics.
            </p>

            {/* Clickable Preset Instructions */}
            <div className="w-full space-y-2.5 text-left">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Select a Mentor Action
              </span>
              {PRESET_PROMPTS.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => onApplySuggestedAction(item.prompt)}
                  disabled={isGenerating}
                  className="w-full bg-slate-900 border border-slate-800 hover:border-blue-500 hover:bg-slate-900/80 p-3 rounded-xl transition text-left flex items-start gap-2.5 shadow-sm group"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-blue-400 mt-0.5 group-hover:translate-x-0.5 transition" />
                  <div>
                    <span className="text-xs font-bold text-white block group-hover:text-blue-400 transition">
                      {item.label}
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5 leading-relaxed">
                      "{item.prompt}"
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col max-w-[85%] ${
              msg.role === "user" ? "ml-auto items-end" : "mr-auto items-start"
            }`}
          >
            <div className={`p-3.5 rounded-2xl text-xs leading-relaxed ${
              msg.role === "user"
                ? "bg-blue-600 text-white rounded-br-none shadow"
                : "bg-slate-900 border border-slate-800 text-slate-200 rounded-bl-none"
            }`}>
              <p className="whitespace-pre-wrap">{msg.text}</p>
            </div>
            <span className="text-[9px] text-slate-600 font-mono mt-1">
              {msg.role === "user" ? "You" : "AI Mentor"} • {msg.timestamp}
            </span>
          </div>
        ))}

        {/* Loading / Generating Indicator */}
        {isGenerating && (
          <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 mr-auto max-w-[85%] flex flex-col gap-3 shadow-lg">
            <div className="flex items-center gap-2.5">
              <RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" />
              <span className="text-xs font-semibold text-slate-300">Evaluating shape parameters...</span>
            </div>
            {/* Intelligent reassuring CAD loader statuses */}
            <div className="space-y-1 border-l-2 border-slate-800 pl-3">
              <span className="text-[10px] text-slate-500 block animate-pulse">
                ⚡ Simulating material forces
              </span>
              <span className="text-[10px] text-slate-500 block animate-pulse" style={{ animationDelay: "0.2s" }}>
                📐 Calculating 2D vertex stability
              </span>
              <span className="text-[10px] text-slate-500 block animate-pulse" style={{ animationDelay: "0.4s" }}>
                🛡️ Verifying layer-adhesion printability
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Interactive prompt input form */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-900 bg-slate-950">
        <div className="relative">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isGenerating}
            placeholder={
              isGenerating
                ? "AI Mentor is thinking..."
                : "e.g., make the base slightly wider for balance"
            }
            className="w-full bg-slate-900 hover:bg-slate-900/80 focus:bg-slate-900 border border-slate-800 focus:border-blue-500 text-slate-200 placeholder-slate-500 rounded-xl pl-4 pr-12 py-3.5 text-xs transition outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isGenerating}
            className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-lg transition ${
              inputText.trim() && !isGenerating
                ? "bg-blue-600 hover:bg-blue-500 text-white shadow shadow-blue-500/10"
                : "bg-slate-800 text-slate-500 cursor-not-allowed"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
