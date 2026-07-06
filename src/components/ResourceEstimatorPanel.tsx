/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { ReversePromptAnalysis } from "../types";
import { 
  Coins, 
  Cpu, 
  Zap, 
  Settings2, 
  Clock, 
  HelpCircle, 
  Sparkles, 
  Play, 
  Info, 
  TrendingUp,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface ResourceEstimatorPanelProps {
  analysis: ReversePromptAnalysis | null;
}

interface EngineCost {
  name: string;
  badge: string;
  badgeColor: string;
  credits: number;
  tokens: number;
  latencySeconds: number;
  usdEquivalent: number;
  efficiencyScore: number; // 1-100 rating
  proText: string;
  conText: string;
}

export const ResourceEstimatorPanel: React.FC<ResourceEstimatorPanelProps> = ({ analysis }) => {
  const [batchSize, setBatchSize] = useState<number>(4);
  const [aspectRatio, setAspectRatio] = useState<string>("1:1");
  const [qualityTier, setQualityTier] = useState<"low" | "medium" | "high">("medium");
  const [activeMetric, setActiveMetric] = useState<"credits" | "tokens" | "latency" | "usd">("credits");
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const [simCompleted, setSimCompleted] = useState<boolean>(false);

  // Fallback if no analysis is present
  const baseWords = analysis 
    ? (analysis.fluxPrompt?.split(/\s+/).length || 50) 
    : 45;

  // Multipliers based on configuration
  const ratioMultiplier = {
    "1:1": 1.0,
    "16:9": 1.25,
    "4:3": 1.15,
    "9:16": 1.22,
    "2.39:1": 1.40,
  }[aspectRatio] || 1.0;

  const tierMultiplier = {
    low: 0.5,
    medium: 1.0,
    high: 1.8,
  }[qualityTier];

  // Dynamic cost calculation function
  const getEngineCosts = (): EngineCost[] => {
    // 1. Flux
    const fluxCreditsBase = qualityTier === "low" ? 0.5 : qualityTier === "medium" ? 2.0 : 3.5;
    const fluxTokens = Math.ceil(baseWords * 1.34);
    const fluxLatency = (qualityTier === "low" ? 1.5 : qualityTier === "medium" ? 6.2 : 14.5) * ratioMultiplier;

    // 2. Midjourney V6 (1 credit = 1 GPU Minute approx)
    const mjCreditsBase = qualityTier === "low" ? 0.1 : qualityTier === "medium" ? 0.4 : 1.0;
    const mjTokens = Math.ceil(baseWords * 1.25);
    const mjLatency = (qualityTier === "low" ? 15.0 : qualityTier === "medium" ? 28.0 : 55.0) * ratioMultiplier;

    // 3. SDXL
    const sdxlCreditsBase = qualityTier === "low" ? 0.1 : qualityTier === "medium" ? 0.8 : 1.6;
    const sdxlTokens = Math.ceil(baseWords * 1.25);
    const sdxlLatency = (qualityTier === "low" ? 0.8 : qualityTier === "medium" ? 3.1 : 7.4) * ratioMultiplier;

    // 4. DALL-E 3
    const dalleUsdBase = qualityTier === "low" ? 0.040 : qualityTier === "medium" ? 0.080 : 0.120;
    const dalleTokens = Math.ceil(baseWords * 1.38);
    const dalleLatency = (qualityTier === "low" ? 3.8 : qualityTier === "medium" ? 8.5 : 12.0) * ratioMultiplier;

    return [
      {
        name: "Flux.1 (Schnell/Dev/Pro)",
        badge: "Highest Realism",
        badgeColor: "bg-purple-100 text-purple-700 border border-purple-200",
        credits: parseFloat((fluxCreditsBase * batchSize).toFixed(1)),
        tokens: fluxTokens,
        latencySeconds: parseFloat((fluxLatency * batchSize).toFixed(1)),
        usdEquivalent: parseFloat((fluxCreditsBase * 0.02 * batchSize).toFixed(3)),
        efficiencyScore: qualityTier === "high" ? 78 : qualityTier === "medium" ? 88 : 95,
        proText: "Exceptional prompt compliance, pristine hand/anatomical render accuracy",
        conText: "Dev/Pro models require higher credit balance and slower step computation"
      },
      {
        name: "Midjourney V6",
        badge: "Artistic Elegance",
        badgeColor: "bg-blue-100 text-blue-700 border border-blue-200",
        credits: parseFloat((mjCreditsBase * batchSize).toFixed(2)),
        tokens: mjTokens,
        latencySeconds: parseFloat((mjLatency).toFixed(1)), // Midjourney queues in parallel
        usdEquivalent: parseFloat((mjCreditsBase * 0.05 * batchSize).toFixed(3)),
        efficiencyScore: qualityTier === "high" ? 81 : qualityTier === "medium" ? 90 : 96,
        proText: "Unmatched cinematic style, organic texturing, and lighting depth",
        conText: "Strictly limited to ~77 CLIP tokens; text truncations occur past threshold"
      },
      {
        name: "SDXL (Stable Diffusion)",
        badge: "Maximum Speed",
        badgeColor: "bg-amber-100 text-amber-700 border border-amber-200",
        credits: parseFloat((sdxlCreditsBase * batchSize).toFixed(1)),
        tokens: sdxlTokens,
        latencySeconds: parseFloat((sdxlLatency * batchSize).toFixed(1)),
        usdEquivalent: parseFloat((sdxlCreditsBase * 0.015 * batchSize).toFixed(3)),
        efficiencyScore: qualityTier === "low" ? 98 : qualityTier === "medium" ? 92 : 84,
        proText: "Incredibly cost-efficient, lightning-fast rendering, highly customizable",
        conText: "Requires tag-separated visual shorthand; prone to abstract anatomical glitches"
      },
      {
        name: "DALL-E 3 (OpenAI)",
        badge: "Vivid Storytelling",
        badgeColor: "bg-teal-100 text-teal-700 border border-teal-200",
        credits: parseFloat((dalleUsdBase * 10 * batchSize).toFixed(1)), // Scale DALL-E to credits for comparative view
        tokens: dalleTokens,
        latencySeconds: parseFloat((dalleLatency * batchSize).toFixed(1)),
        usdEquivalent: parseFloat((dalleUsdBase * batchSize).toFixed(2)),
        efficiencyScore: qualityTier === "high" ? 72 : qualityTier === "medium" ? 80 : 86,
        proText: "Immersive narrative translation, excellent text integration inside renders",
        conText: "Flat-rate pricing is relatively expensive; lacks raw aesthetic customization"
      }
    ];
  };

  const engines = getEngineCosts();

  // Find the most efficient and fastest
  const fastestEngine = [...engines].sort((a, b) => a.latencySeconds - b.latencySeconds)[0];
  const mostEfficient = [...engines].sort((a, b) => b.efficiencyScore - a.efficiencyScore)[0];

  const handleSimulate = () => {
    setIsSimulating(true);
    setSimCompleted(false);
    setTimeout(() => {
      setIsSimulating(false);
      setSimCompleted(true);
    }, 2400);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6" id="resource-estimator-panel">
      
      {/* Configuration Column */}
      <div className="xl:col-span-4 space-y-6">
        <div className="nm-flat-raised rounded-[28px] p-6">
          <div className="flex items-center gap-2 mb-5 pb-3 border-b border-slate-200/50">
            <span className="p-2 nm-inset-sm rounded-xl text-slate-800">
              <Settings2 className="w-4 h-4" />
            </span>
            <div>
              <h4 className="text-sm font-extrabold text-slate-800">Parameters</h4>
              <p className="text-[10px] text-slate-400 font-mono font-bold">Simulate production parameters</p>
            </div>
          </div>

          <div className="space-y-6 font-sans">
            {/* Batch Size */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-600 pl-1">Batch Size (Images)</label>
                <span className="text-xs font-extrabold font-mono text-indigo-600 nm-inset-sm px-2.5 py-0.5 rounded-lg">
                  {batchSize} renders
                </span>
              </div>
              <div className="py-2 px-1">
                <input
                  type="range"
                  min="1"
                  max="20"
                  value={batchSize}
                  onChange={(e) => setBatchSize(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-200 nm-inset-sm rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-hidden"
                />
              </div>
              <div className="flex justify-between text-[9px] text-slate-400 font-mono font-bold px-1">
                <span>1 img</span>
                <span>10 img</span>
                <span>20 img</span>
              </div>
            </div>

            {/* Aspect Ratio Selector */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-600 pl-1">Target Aspect Ratio</label>
              <div className="grid grid-cols-5 gap-2">
                {["1:1", "16:9", "4:3", "9:16", "2.39:1"].map((r) => (
                  <button
                    key={r}
                    onClick={() => setAspectRatio(r)}
                    className={`py-2 text-xs font-bold rounded-xl text-center transition-all cursor-pointer ${
                      aspectRatio === r
                        ? "nm-inset-sm text-indigo-600 font-extrabold"
                        : "nm-btn-flat text-slate-500"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality Tier Selector */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-600 pl-1">Quality/Optimization level</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "low", title: "Eco/Speed", desc: "4-8 steps" },
                  { id: "medium", title: "Standard", desc: "25-30 steps" },
                  { id: "high", title: "HQ Render", desc: "50+ steps" }
                ].map((tier) => (
                  <button
                    key={tier.id}
                    onClick={() => setQualityTier(tier.id as any)}
                    className={`p-3 text-left rounded-2xl transition-all cursor-pointer ${
                      qualityTier === tier.id
                        ? "nm-inset-sm text-indigo-600"
                        : "nm-btn-flat text-slate-600"
                    }`}
                  >
                    <div className="text-[11px] font-extrabold">{tier.title}</div>
                    <div className={`text-[9px] mt-0.5 font-bold ${qualityTier === tier.id ? "text-indigo-500/80" : "text-slate-400"}`}>
                      {tier.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Recommendation Badge */}
        <div className="nm-flat-raised rounded-[28px] p-6 border border-indigo-100/30 bg-gradient-to-br from-indigo-50/20 to-slate-50/10 space-y-4">
          <div className="flex items-center gap-2">
            <span className="p-1.5 nm-inset-sm rounded-lg text-indigo-600">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-xs font-extrabold text-slate-800">Smart Target Advice</span>
          </div>

          <div className="space-y-3 font-sans text-xs text-slate-600 leading-relaxed">
            <div className="flex items-start gap-2.5 nm-inset-sm p-3 rounded-2xl">
              <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
              <p>
                <strong>Ideal Cost Engine:</strong> <span className="text-emerald-700 font-extrabold">{mostEfficient.name}</span> has the highest efficiency score of <strong>{mostEfficient.efficiencyScore}%</strong> under current parameters.
              </p>
            </div>
            <div className="flex items-start gap-2.5 nm-inset-sm p-3 rounded-2xl">
              <div className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
              <p>
                <strong>Fastest Delivery:</strong> <span className="text-blue-700 font-extrabold">{fastestEngine.name}</span> executes in approx <strong>{fastestEngine.latencySeconds}s</strong> for {batchSize} images.
              </p>
            </div>
            {analysis && (analysis.style?.toLowerCase().includes("anime") || analysis.style?.toLowerCase().includes("clay")) && (
              <div className="flex items-start gap-2.5 nm-inset-sm p-3 rounded-2xl bg-purple-50/20 border border-purple-100/30">
                <Info className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <p className="text-[10px] text-purple-700 font-bold">
                  Detected non-photorealistic art style (<em>{analysis.style}</em>). We suggest utilizing <strong>Midjourney V6</strong> with <strong>Aesthetic Preset</strong> enabled.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Comparisons Column */}
      <div className="xl:col-span-8 space-y-6">
        
        {/* Metric Selector Card */}
        <div className="nm-flat-raised rounded-[28px] p-6">
          <div className="flex items-center justify-between flex-wrap gap-4 mb-6 border-b border-slate-200/50 pb-4">
            <div>
              <h3 className="font-sans font-extrabold text-slate-800 text-sm">Provider Comparison Matrix</h3>
              <p className="text-xs text-slate-400 mt-0.5 font-mono font-bold">Simulated breakdown across key resources.</p>
            </div>

            {/* Metrics Toggle */}
            <div className="nm-inset-sm p-1 rounded-2xl flex bg-nm-canvas">
              {(["credits", "tokens", "latency", "usd"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setActiveMetric(m)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                    activeMetric === m
                      ? "nm-flat-raised-sm text-slate-800"
                      : "bg-transparent text-slate-400 hover:text-slate-600"
                  }`}
                >
                  {m === "latency" ? "Latency" : m === "usd" ? "USD" : m}
                </button>
              ))}
            </div>
          </div>

          {/* Engine Metric Progress Bars */}
          <div className="space-y-6">
            {engines.map((eng) => {
              // Calculate relative progress bar width based on active metric
              let currentVal = 0;
              let maxVal = 1;
              let suffix = "";
              let description = "";

              if (activeMetric === "credits") {
                currentVal = eng.credits;
                maxVal = Math.max(...engines.map((e) => e.credits));
                suffix = " Credits";
                description = "Standard system credits used for prompt rendering.";
              } else if (activeMetric === "tokens") {
                currentVal = eng.tokens;
                maxVal = Math.max(...engines.map((e) => e.tokens));
                suffix = " Tokens";
                description = "Estimated text sub-words passed to the LLM/CLIP pipeline.";
              } else if (activeMetric === "latency") {
                currentVal = eng.latencySeconds;
                maxVal = Math.max(...engines.map((e) => e.latencySeconds));
                suffix = "s";
                description = "Predicted completion time (includes queue times).";
              } else {
                currentVal = eng.usdEquivalent;
                maxVal = Math.max(...engines.map((e) => e.usdEquivalent));
                suffix = " USD";
                description = "Equivalent monetary value in developer API subscription rates.";
              }

              const percentage = Math.max(8, (currentVal / maxVal) * 100);

              return (
                <div key={eng.name} className="space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-slate-800">{eng.name}</span>
                      <span className={`text-[8px] px-2 py-0.5 rounded-full border font-mono font-bold shadow-2xs ${eng.badgeColor}`}>
                        {eng.badge}
                      </span>
                    </div>
                    <div className="font-mono font-extrabold text-slate-800 nm-inset-sm px-2.5 py-0.5 rounded-lg text-[11px]">
                      {activeMetric === "usd" ? `$${currentVal.toFixed(3)}` : currentVal}
                      {suffix}
                    </div>
                  </div>

                  {/* Progressive Bar */}
                  <div className="h-3.5 bg-nm-canvas nm-inset-sm rounded-full overflow-hidden relative">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.8, ease: "easeOut" }}
                      className={`h-full rounded-full ${
                        activeMetric === "credits" ? "bg-indigo-500" :
                        activeMetric === "tokens" ? "bg-purple-500" :
                        activeMetric === "latency" ? "bg-sky-500" : "bg-emerald-500"
                      }`}
                    />
                  </div>

                  {/* Pros & Cons detailed annotation */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[10px] font-sans text-slate-500 nm-inset-sm p-2.5 rounded-xl">
                    <div className="flex items-center gap-1.5 pl-1.5">
                      <span className="text-emerald-500 font-extrabold shrink-0">✓</span>
                      <span className="truncate font-semibold text-slate-600">{eng.proText}</span>
                    </div>
                    <div className="flex items-center gap-1.5 pl-1.5">
                      <span className="text-amber-500 font-extrabold shrink-0">✗</span>
                      <span className="truncate font-semibold text-slate-500">{eng.conText}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Metric descriptive tip */}
          <div className="mt-6 pt-5 border-t border-slate-200/50 flex items-start gap-2.5 text-[11px] font-sans text-slate-400">
            <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="font-medium">
              Estimates are calculated using standard neural model parameter multipliers (T5-XXL Tokenizer vs. CLIP Tokenizer limits, step sizes, resolution aspect ratios, and standard container rendering latencies). 
            </p>
          </div>
        </div>

        {/* Interactive Generation Simulator */}
        <div className="nm-flat-raised rounded-[28px] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/50 flex-wrap gap-3">
            <div>
              <h4 className="text-sm font-extrabold text-slate-800">Production Simulation Terminal</h4>
              <p className="text-xs text-slate-400 font-mono font-bold">Simulate visual compilation & credit expenditure</p>
            </div>
            <button
              onClick={handleSimulate}
              disabled={isSimulating}
              className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer ${
                isSimulating
                  ? "nm-inset-sm text-slate-400"
                  : "nm-btn-accent text-white"
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>{isSimulating ? "Compiling..." : "Run Simulated Batch"}</span>
            </button>
          </div>

          <div className="relative min-h-[140px] nm-inset-dark rounded-[24px] p-5 font-mono text-xs text-indigo-300 leading-relaxed overflow-hidden border border-slate-900/60 shadow-inner">
            {/* Simulation States */}
            {!isSimulating && !simCompleted && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                <Cpu className="w-8 h-8 text-slate-700 animate-bounce mb-2" />
                <span className="text-slate-500 text-[10px] font-bold">Click "Run Simulated Batch" to model the pipeline compilation steps and check system responses.</span>
              </div>
            )}

            {isSimulating && (
              <div className="space-y-1.5 animate-pulse">
                <p className="text-emerald-400 font-bold">&gt; INITIALIZING ESTIMATION SIMULATOR... v1.0.4</p>
                <p className="text-slate-500">&gt; Prompt word count: {baseWords} words | Quality Tier: {qualityTier.toUpperCase()}</p>
                <p className="text-slate-500">&gt; Testing T5-XXL (Flux) tokenizer tensors...</p>
                <p className="text-slate-500">&gt; Compiling CLIP embeddings & aspect ratio parameters ({aspectRatio})...</p>
                <p className="text-indigo-400 font-bold">&gt; PIPELINE COMPUTATION IN PROGRESS...</p>
              </div>
            )}

            {simCompleted && (
              <div className="space-y-2 text-[11px]">
                <div className="flex items-center justify-between text-emerald-400 border-b border-slate-800/80 pb-1.5">
                  <span className="font-bold">&gt; PIPELINE COMPILATION SUCCESSFUL ✓</span>
                  <span className="text-slate-500 text-[10px]">SESSION: 0x8FA43</span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-slate-300 pt-1">
                  <div className="space-y-1.5">
                    <p className="text-slate-500 text-[9px] uppercase font-extrabold">Parameters Mode</p>
                    <p className="text-white font-medium">Batch Size: {batchSize} images</p>
                    <p className="text-white font-medium">Aspect Ratio: {aspectRatio}</p>
                    <p className="text-white font-medium">Quality Preset: {qualityTier}</p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-slate-500 text-[9px] uppercase font-extrabold">Simulated Expenditure</p>
                    <p className="text-emerald-300 font-bold">Flux Pro Est: {engines[0].credits} Credits</p>
                    <p className="text-blue-300 font-bold">Midjourney Est: {engines[1].credits} GPU-m</p>
                    <p className="text-amber-300 font-bold">SDXL Est: {engines[2].credits} Credits</p>
                  </div>
                </div>
                <div className="bg-slate-950/80 p-2.5 rounded-xl border border-slate-800/60 mt-3 text-[10px] text-slate-400 flex items-center gap-2">
                  <TrendingUp className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>Conclusion: Stable Diffusion SDXL is the most optimal target for rapid low-cost iteration, while Flux.1 offers superior fidelity.</span>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
