/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Copy, 
  Check, 
  Edit3, 
  Save, 
  RotateCcw, 
  Cpu, 
  Coins, 
  AlertTriangle, 
  Zap, 
  Columns, 
  GitCompare, 
  Sparkles, 
  CheckCircle2 
} from "lucide-react";
import { motion } from "motion/react";

interface StylePreset {
  name: string;
  prepend: string;
  append: string;
}

const STYLE_PRESETS: StylePreset[] = [
  { name: "Default (No Preset)", prepend: "", append: "" },
  { name: "Cinematic 🎬", prepend: "", append: ", cinematic lighting, highly detailed, dramatic atmosphere, photo-realistic, depth of field" },
  { name: "Cyberpunk 🌆", prepend: "Cyberpunk style ", append: ", neon lights, futuristic cybernetic details, high-tech atmosphere, octane render" },
  { name: "Watercolor 🎨", prepend: "Watercolor painting of ", append: ", soft colors, wet-on-wet watercolor style, artistic paper texture, splash art" },
  { name: "Retro Anime 💮", prepend: "90s retro anime aesthetic of ", append: ", hand-drawn visual style, vintage cell shaded animation colors" },
  { name: "Minimalist Vector 📐", prepend: "Minimalist flat vector illustration of ", append: ", clean geometric shapes, solid background, contemporary graphic design" },
  { name: "3D Claymation 🧸", prepend: "Cute 3D claymation figure of ", append: ", soft plasticine clay textures, warm lighting, playful model" },
  { name: "Dark Fantasy 🏰", prepend: "Dark fantasy illustration of ", append: ", grim atmospheric shadows, gothic ruins, mist, moody epic key light" }
];

interface PromptCardProps {
  id: string;
  title: string;
  description: string;
  initialValue: string;
  badgeText: string;
  badgeColor: string;
  fidelityScore: number;
  onValueChange?: (newValue: string) => void;
}

const getScoreColor = (score: number) => {
  if (score >= 90) return { text: "text-emerald-600", stroke: "#10b981", bg: "bg-emerald-50" };
  if (score >= 80) return { text: "text-indigo-600", stroke: "#4f46e5", bg: "bg-indigo-50" };
  if (score >= 70) return { text: "text-amber-600", stroke: "#d97706", bg: "bg-amber-50" };
  return { text: "text-rose-600", stroke: "#e11d48", bg: "bg-rose-50" };
};

// Advanced dynamic fidelity calculation based on prompt detail, presets and quality
const calculateFidelityForText = (text: string, baseScore: number, selectedPreset: StylePreset) => {
  let score = baseScore;
  const words = text.split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  
  if (words < 12) {
    score -= Math.max(1, 12 - words); // Penalty for very short prompts
  } else if (words > 25) {
    score += Math.min(6, Math.floor((words - 25) / 4)); // Bonus for detail
  }

  const lowerText = text.toLowerCase();
  
  // High quality keywords
  const positiveKeywords = [
    "detailed", "lighting", "photorealistic", "atmosphere", "cinematic", 
    "unreal", "octane", "volumetric", "texture", "studio", "glowing", 
    "ambient", "sharp", "depth", "raytracing", "hdr", "render", "gorgeous",
    "elegant", "beautiful", "masterpiece", "pristine", "hd"
  ];
  positiveKeywords.forEach(kw => {
    if (lowerText.includes(kw)) {
      score += 0.8;
    }
  });

  // Low quality keywords
  const negativeKeywords = [
    "bad", "ugly", "blurry", "worst", "low quality", "lowres", "amateur", 
    "disfigured", "deformed", "mutilated"
  ];
  negativeKeywords.forEach(kw => {
    if (lowerText.includes(kw)) {
      score -= 2.5;
    }
  });

  if (selectedPreset.name !== "Default (No Preset)") {
    score += 4;
  }

  return Math.max(15, Math.min(100, Math.round(score)));
};

export const PromptCard: React.FC<PromptCardProps> = ({
  id,
  title,
  description,
  initialValue,
  badgeText,
  badgeColor,
  fidelityScore,
  onValueChange,
}) => {
  // Main/A State
  const [baseValue, setBaseValue] = useState(initialValue);
  const [selectedPreset, setSelectedPreset] = useState<StylePreset>(STYLE_PRESETS[0]);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qualityMode, setQualityMode] = useState<"low" | "medium" | "high">("medium");

  // Comparison/B State
  const [isSplitMode, setIsSplitMode] = useState(false);
  const [baseValueB, setBaseValueB] = useState(initialValue);
  const [selectedPresetB, setSelectedPresetB] = useState<StylePreset>(STYLE_PRESETS[0]);
  const [copiedB, setCopiedB] = useState(false);
  const [qualityModeB, setQualityModeB] = useState<"low" | "medium" | "high">("medium");
  const [activeVersion, setActiveVersion] = useState<"A" | "B">("A");

  // Sync state if initialValue changes (e.g. loading another history item)
  useEffect(() => {
    setBaseValue(initialValue);
    setSelectedPreset(STYLE_PRESETS[0]);
    setBaseValueB(initialValue);
    setSelectedPresetB(STYLE_PRESETS[0]);
    setIsSplitMode(false);
    setActiveVersion("A");
  }, [initialValue]);

  // Compute the current active prompt with prepends & appends
  const activeValue = `${selectedPreset.prepend}${baseValue}${selectedPreset.append}`;
  const activeValueB = `${selectedPresetB.prepend}${baseValueB}${selectedPresetB.append}`;

  // Word count and token estimators for A
  const wordCount = activeValue.split(/\s+/).filter(Boolean).length;
  let tokenMultiplier = 1.3;
  if (id === "flux") tokenMultiplier = 1.34;
  else if (id === "midjourney" || id === "sdxl") tokenMultiplier = 1.25;
  else if (id === "gpt") tokenMultiplier = 1.38;
  const estimatedTokens = Math.max(1, Math.ceil(wordCount * tokenMultiplier));
  const showClipWarning = (id === "sdxl" || id === "midjourney") && estimatedTokens > 77;

  // Word count and token estimators for B
  const wordCountB = activeValueB.split(/\s+/).filter(Boolean).length;
  const estimatedTokensB = Math.max(1, Math.ceil(wordCountB * tokenMultiplier));
  const showClipWarningB = (id === "sdxl" || id === "midjourney") && estimatedTokensB > 77;

  // Quality estimates builder
  const getResourceEstimation = () => {
    switch (id) {
      case "flux":
        return {
          unit: "Credits",
          modes: [
            { id: "low" as const, label: "Schnell (Eco, 4 steps)", val: "0.5 Credits", speed: "⚡ Ultra Fast (~1.5s)" },
            { id: "medium" as const, label: "Dev (Balanced, 28 steps)", val: "2.0 Credits", speed: "⏱️ Standard (~6s)" },
            { id: "high" as const, label: "Pro (Ultra, 50 steps)", val: "3.5 Credits", speed: "🔮 Cinematic (~15s)" }
          ]
        };
      case "midjourney":
        return {
          unit: "GPU Mins",
          modes: [
            { id: "low" as const, label: "Relax Mode (Tier-queued)", val: "0.1 GPU-m", speed: "⏱️ Relaxed (Queue-based)" },
            { id: "medium" as const, label: "Fast (1x quality / Standard)", val: "0.4 GPU-m", speed: "⚡ Fast (~30s)" },
            { id: "high" as const, label: "HQ Mode (2x quality render)", val: "1.0 GPU-m", speed: "🔮 Detailed (~60s)" }
          ]
        };
      case "sdxl":
        return {
          unit: "Credits",
          modes: [
            { id: "low" as const, label: "Turbo/Lightning (4-8 steps)", val: "0.1 Credits", speed: "⚡ Instant (~0.8s)" },
            { id: "medium" as const, label: "Standard Refined (30 steps)", val: "0.8 Credits", speed: "⏱️ Balanced (~3s)" },
            { id: "high" as const, label: "Max Detail (50 steps + Refiner)", val: "1.6 Credits", speed: "🔮 Intensive (~7s)" }
          ]
        };
      default: // DALL-E 3 & others
        return {
          unit: "USD",
          modes: [
            { id: "low" as const, label: "Standard (1024x1024 / Speed)", val: "$0.040 USD", speed: "⚡ Rapid (~4s)" },
            { id: "medium" as const, label: "High Definition (1024x1024)", val: "$0.080 USD", speed: "⏱️ Standard (~9s)" },
            { id: "high" as const, label: "HD Wide (1792x1024 Ultra)", val: "$0.120 USD", speed: "🔮 Wide-Angle (~12s)" }
          ]
        };
    }
  };

  const resourceData = getResourceEstimation();
  const activeMode = resourceData.modes.find(m => m.id === qualityMode) || resourceData.modes[1];
  const activeModeB = resourceData.modes.find(m => m.id === qualityModeB) || resourceData.modes[1];

  // Dynamic fidelity scores
  const currentScoreA = calculateFidelityForText(activeValue, fidelityScore, selectedPreset);
  const currentScoreB = calculateFidelityForText(activeValueB, fidelityScore, selectedPresetB);

  const scoreColorsA = getScoreColor(currentScoreA);
  const scoreColorsB = getScoreColor(currentScoreB);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  const handleCopyB = async () => {
    try {
      await navigator.clipboard.writeText(activeValueB);
      setCopiedB(true);
      setTimeout(() => setCopiedB(false), 2000);
    } catch (err) {
      console.error("Failed to copy text B: ", err);
    }
  };

  const handleReset = () => {
    setBaseValue(initialValue);
    setSelectedPreset(STYLE_PRESETS[0]);
    setBaseValueB(initialValue);
    setSelectedPresetB(STYLE_PRESETS[0]);
    setIsEditing(false);
    setActiveVersion("A");
    if (onValueChange) {
      onValueChange(initialValue);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setBaseValue(newValue);
    setSelectedPreset(STYLE_PRESETS[0]);
    if (activeVersion === "A" && onValueChange) {
      onValueChange(newValue);
    }
  };

  const handleChangeB = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setBaseValueB(newValue);
    setSelectedPresetB(STYLE_PRESETS[0]);
    if (activeVersion === "B" && onValueChange) {
      onValueChange(newValue);
    }
  };

  const toggleEdit = () => {
    if (isEditing) {
      setIsEditing(false);
    } else {
      const bakedValue = `${selectedPreset.prepend}${baseValue}${selectedPreset.append}`;
      setBaseValue(bakedValue);
      setSelectedPreset(STYLE_PRESETS[0]);
      setIsEditing(true);
    }
  };

  const handlePresetSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const presetName = e.target.value;
    const preset = STYLE_PRESETS.find(p => p.name === presetName) || STYLE_PRESETS[0];
    setSelectedPreset(preset);
    
    const newValue = `${preset.prepend}${baseValue}${preset.append}`;
    if (activeVersion === "A" && onValueChange) {
      onValueChange(newValue);
    }
  };

  const handlePresetSelectB = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const presetName = e.target.value;
    const preset = STYLE_PRESETS.find(p => p.name === presetName) || STYLE_PRESETS[0];
    setSelectedPresetB(preset);
    
    const newValue = `${preset.prepend}${baseValueB}${preset.append}`;
    if (activeVersion === "B" && onValueChange) {
      onValueChange(newValue);
    }
  };

  const toggleSplitMode = () => {
    if (isSplitMode) {
      // Exiting Split View
      // If version B was active, merge its content and presets back to the primary state
      if (activeVersion === "B") {
        setBaseValue(baseValueB);
        setSelectedPreset(selectedPresetB);
        setQualityMode(qualityModeB);
        if (onValueChange) {
          onValueChange(activeValueB);
        }
      }
      setIsSplitMode(false);
      setActiveVersion("A");
    } else {
      // Entering Split View - clone version A into version B
      setBaseValueB(baseValue);
      setSelectedPresetB(selectedPreset);
      setQualityModeB(qualityMode);
      setActiveVersion("A");
      setIsSplitMode(true);
    }
  };

  // Compare output verdicts
  const getVerdict = () => {
    const diff = currentScoreB - currentScoreA;
    if (diff === 0) {
      return {
        text: "Both versions achieve matching predicted output fidelity.",
        icon: <GitCompare className="w-4 h-4 text-slate-500" />,
        color: "bg-slate-50 border-slate-200 text-slate-700"
      };
    }
    if (diff > 0) {
      return {
        text: `Version B has +${diff}% higher predicted output fidelity score!`,
        icon: <Sparkles className="w-4 h-4 text-emerald-500 animate-bounce" />,
        color: "bg-emerald-50/70 border-emerald-100 text-emerald-800"
      };
    }
    return {
      text: `Version A has +${Math.abs(diff)}% higher predicted output fidelity score.`,
      icon: <Sparkles className="w-4 h-4 text-indigo-500" />,
      color: "bg-indigo-50/70 border-indigo-100 text-indigo-800"
    };
  };

  const verdict = getVerdict();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`nm-flat-raised rounded-[28px] overflow-hidden flex flex-col transition-all duration-300 p-5 ${
        isSplitMode ? "ring-2 ring-indigo-500/20" : ""
      }`}
      id={`prompt-card-${title.toLowerCase().replace(/\s+/g, "-")}`}
    >
      {/* Header */}
      <div className="pb-4 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3.5">
          {/* Radial Fidelity Gauge (Hidden or combined in Split View) */}
          {!isSplitMode && (
            <div className="relative flex items-center justify-center w-12 h-12 shrink-0 nm-flat-raised-sm rounded-full" title={`Predicted output fidelity: ${currentScoreA}%`}>
              <svg className="w-10 h-10 transform -rotate-90">
                <circle
                  cx="20"
                  cy="20"
                  r="16"
                  className="stroke-slate-200/50 fill-none"
                  strokeWidth="2.5"
                />
                <motion.circle
                  cx="20"
                  cy="20"
                  r="16"
                  className="fill-none"
                  stroke={scoreColorsA.stroke}
                  strokeWidth="3"
                  strokeDasharray={100}
                  initial={{ strokeDashoffset: 100 }}
                  animate={{ strokeDashoffset: 100 - (100 * Math.min(100, Math.max(0, currentScoreA))) / 100 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-[10px] font-mono font-bold leading-none ${scoreColorsA.text}`}>
                  {currentScoreA}
                </span>
                <span className="text-[5px] font-mono font-bold text-slate-400 uppercase leading-none mt-0.5">
                  FID
                </span>
              </div>
            </div>
          )}

          {isSplitMode && (
            <div className="p-3 nm-inset-sm text-indigo-600 rounded-2xl">
              <Columns className="w-5 h-5" />
            </div>
          )}

          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-sans font-bold text-slate-800 tracking-tight text-base">
                {title}
              </h3>
              <span className={`text-[9px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full font-bold shadow-2xs ${badgeColor}`}>
                {badgeText}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 font-sans leading-relaxed max-w-md">
              {description}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 ml-auto">
          {/* Split Mode Toggle Button */}
          <button
            onClick={toggleSplitMode}
            className={`px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
              isSplitMode 
                ? "nm-btn-accent text-white" 
                : "nm-btn-flat text-slate-600"
            }`}
            title="Toggle Side-by-Side Prompt Split View"
          >
            <Columns className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isSplitMode ? "Exit Compare" : "Compare"}</span>
          </button>

          {/* Reset Action */}
          {(baseValue !== initialValue || selectedPreset !== STYLE_PRESETS[0] || (isSplitMode && (baseValueB !== initialValue || selectedPresetB !== STYLE_PRESETS[0]))) && (
            <button
              onClick={handleReset}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl nm-btn-flat transition-colors cursor-pointer"
              title="Reset both to parsed versions"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          
          {/* Edit/Copy - only visible in non-split single view */}
          {!isSplitMode && (
            <button
              onClick={toggleEdit}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isEditing 
                  ? "text-emerald-700 nm-inset-sm bg-emerald-50/50" 
                  : "text-slate-500 hover:text-slate-800 nm-btn-flat"
              }`}
              title={isEditing ? "Save Prompt" : "Edit Prompt"}
            >
              {isEditing ? <Save className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
            </button>
          )}

          {!isSplitMode && (
            <button
              onClick={handleCopy}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                copied
                  ? "nm-inset-sm text-emerald-700 font-bold"
                  : "nm-btn-accent text-white"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Dynamic Main Body render based on View Mode */}
      {isSplitMode ? (
        <div className="flex flex-col flex-1 mt-2 gap-4">
          
          {/* Comparison Verdict Banner - Beautifully Soft Inset */}
          <div className={`p-3.5 rounded-2xl flex items-center gap-2.5 text-xs font-bold font-sans nm-inset-sm ${verdict.color}`}>
            {verdict.icon}
            <span className="flex-1">{verdict.text}</span>
            <span className="text-[10px] text-slate-400 font-mono font-medium hidden md:inline-block">
              Fidelity Comparison
            </span>
          </div>

          {/* Side-by-Side Splits */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            
            {/* COLUMN A (Base Version) */}
            <div className={`p-4 rounded-2xl flex flex-col gap-4 transition-all duration-300 ${
              activeVersion === "A" ? "nm-inset-sm bg-indigo-50/10" : "nm-flat-raised-sm opacity-85"
            }`}>
              {/* Header Info */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-sans font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    activeVersion === "A" ? "bg-indigo-600 text-white" : "nm-inset-sm text-slate-600"
                  }`}>
                    Version A (Base)
                  </span>
                  {activeVersion === "A" && (
                    <span className="text-[9px] text-indigo-600 font-bold tracking-tight uppercase flex items-center gap-1 animate-pulse">
                      ● Active
                    </span>
                  )}
                </div>

                {/* Score gauge for A */}
                <div className="flex items-center gap-1.5 nm-inset-sm px-2.5 py-1 rounded-xl">
                  <span className="text-[9px] font-sans font-bold text-slate-400 uppercase tracking-wider">Fidelity:</span>
                  <span className={`text-xs font-mono font-bold ${scoreColorsA.text}`}>
                    {currentScoreA}%
                  </span>
                </div>
              </div>

              {/* Aesthetic Preset dropdown for A */}
              <div className="flex items-center justify-between gap-3 nm-inset-sm p-2 rounded-xl">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider pl-1">Preset A</span>
                <select
                  value={selectedPreset.name}
                  onChange={handlePresetSelect}
                  className="text-xs bg-transparent border-none outline-none text-slate-700 cursor-pointer max-w-[150px] font-bold font-sans"
                >
                  {STYLE_PRESETS.map((p) => (
                    <option key={p.name} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Textarea A */}
              <div className="flex-1 flex flex-col min-h-[140px]">
                <div className="text-[10px] font-sans font-bold text-slate-400 mb-1.5">Interactive Prompt Input:</div>
                <textarea
                  value={baseValue}
                  onChange={handleChange}
                  className="w-full flex-1 p-3.5 text-xs font-mono text-slate-800 nm-inset rounded-xl outline-none border-none resize-y leading-relaxed"
                  placeholder="Type or modify prompt A..."
                />
              </div>

              {/* Real-time pre/appends rendering */}
              {(selectedPreset.prepend || selectedPreset.append) && (
                <div className="p-3 nm-inset-sm rounded-xl text-[10px] font-mono leading-relaxed text-slate-500 break-words">
                  <span className="text-slate-400 uppercase text-[9px] font-bold block mb-1">Previsualized String:</span>
                  {selectedPreset.prepend && <span className="text-indigo-600 font-semibold">{selectedPreset.prepend}</span>}
                  <span>{baseValue}</span>
                  {selectedPreset.append && <span className="text-indigo-600 font-semibold">{selectedPreset.append}</span>}
                </div>
              )}

              {/* Token & CLIP Estimates */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-sans pt-1 flex-wrap gap-2">
                <div className="flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-slate-400" />
                  <span>Est. Tokens: <strong className="font-mono text-slate-700">{estimatedTokens}</strong></span>
                </div>
                {showClipWarning && (
                  <div className="flex items-center gap-0.5 text-amber-600 text-[10px]">
                    <AlertTriangle className="w-3 h-3" />
                    <span>&gt;77 clip threshold</span>
                  </div>
                )}
              </div>

              {/* Action row A */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-200/50 mt-auto">
                <button
                  onClick={() => {
                    setActiveVersion("A");
                    if (onValueChange) onValueChange(activeValue);
                  }}
                  disabled={activeVersion === "A"}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all text-center cursor-pointer ${
                    activeVersion === "A"
                      ? "nm-inset-sm text-indigo-600 font-extrabold cursor-default"
                      : "nm-btn-flat text-slate-700"
                  }`}
                >
                  {activeVersion === "A" ? "✓ Currently Active" : "Apply Version A"}
                </button>
                <button
                  onClick={handleCopy}
                  className="p-2 nm-btn-flat text-slate-600 rounded-xl transition-colors cursor-pointer"
                  title="Copy Prompt A"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* COLUMN B (Comparison Draft) */}
            <div className={`p-4 rounded-2xl flex flex-col gap-4 transition-all duration-300 ${
              activeVersion === "B" ? "nm-inset-sm bg-indigo-50/10" : "nm-flat-raised-sm opacity-85"
            }`}>
              {/* Header Info */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-sans font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                    activeVersion === "B" ? "bg-indigo-600 text-white" : "nm-inset-sm text-slate-600"
                  }`}>
                    Version B (Compare)
                  </span>
                  {activeVersion === "B" && (
                    <span className="text-[9px] text-indigo-600 font-bold tracking-tight uppercase flex items-center gap-1 animate-pulse">
                      ● Active
                    </span>
                  )}
                </div>

                {/* Score gauge for B */}
                <div className="flex items-center gap-1.5 nm-inset-sm px-2.5 py-1 rounded-xl">
                  <span className="text-[9px] font-sans font-bold text-slate-400 uppercase tracking-wider">Fidelity:</span>
                  <span className={`text-xs font-mono font-bold ${scoreColorsB.text}`}>
                    {currentScoreB}%
                  </span>
                </div>
              </div>

              {/* Aesthetic Preset dropdown for B */}
              <div className="flex items-center justify-between gap-3 nm-inset-sm p-2 rounded-xl">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider pl-1">Preset B</span>
                <select
                  value={selectedPresetB.name}
                  onChange={handlePresetSelectB}
                  className="text-xs bg-transparent border-none outline-none text-slate-700 cursor-pointer max-w-[150px] font-bold font-sans"
                >
                  {STYLE_PRESETS.map((p) => (
                    <option key={p.name} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Textarea B */}
              <div className="flex-1 flex flex-col min-h-[140px]">
                <div className="text-[10px] font-sans font-bold text-slate-400 mb-1.5">Interactive Prompt Input:</div>
                <textarea
                  value={baseValueB}
                  onChange={handleChangeB}
                  className="w-full flex-1 p-3.5 text-xs font-mono text-slate-800 nm-inset rounded-xl outline-none border-none resize-y leading-relaxed"
                  placeholder="Type or modify comparison prompt B..."
                />
              </div>

              {/* Real-time pre/appends rendering B */}
              {(selectedPresetB.prepend || selectedPresetB.append) && (
                <div className="p-3 nm-inset-sm rounded-xl text-[10px] font-mono leading-relaxed text-slate-500 break-words">
                  <span className="text-slate-400 uppercase text-[9px] font-bold block mb-1">Previsualized String:</span>
                  {selectedPresetB.prepend && <span className="text-indigo-600 font-semibold">{selectedPresetB.prepend}</span>}
                  <span>{baseValueB}</span>
                  {selectedPresetB.append && <span className="text-indigo-600 font-semibold">{selectedPresetB.append}</span>}
                </div>
              )}

              {/* Token & CLIP Estimates */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-sans pt-1 flex-wrap gap-2">
                <div className="flex items-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-slate-400" />
                  <span>Est. Tokens: <strong className="font-mono text-slate-700">{estimatedTokensB}</strong></span>
                </div>
                {showClipWarningB && (
                  <div className="flex items-center gap-0.5 text-amber-600 text-[10px]">
                    <AlertTriangle className="w-3 h-3" />
                    <span>&gt;77 clip threshold</span>
                  </div>
                )}
              </div>

              {/* Action row B */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-200/50 mt-auto">
                <button
                  onClick={() => {
                    setActiveVersion("B");
                    if (onValueChange) onValueChange(activeValueB);
                  }}
                  disabled={activeVersion === "B"}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all text-center cursor-pointer ${
                    activeVersion === "B"
                      ? "nm-inset-sm text-indigo-600 font-extrabold cursor-default"
                      : "nm-btn-flat text-slate-700"
                  }`}
                >
                  {activeVersion === "B" ? "✓ Currently Active" : "Apply Version B"}
                </button>
                <button
                  onClick={handleCopyB}
                  className="p-2 nm-btn-flat text-slate-600 rounded-xl transition-colors cursor-pointer"
                  title="Copy Prompt B"
                >
                  {copiedB ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

          </div>

          {/* Unified Cost Selector row for comparison */}
          <div className="p-4 nm-flat-raised-sm rounded-2xl grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left side cost config */}
            <div className="flex items-center justify-between nm-inset-sm p-3 rounded-xl text-xs gap-3">
              <div className="flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-amber-500" />
                <span className="font-sans font-bold text-slate-500">Tier A:</span>
                <select 
                  value={qualityMode} 
                  onChange={(e) => setQualityMode(e.target.value as any)}
                  className="text-[11px] font-extrabold bg-transparent border-none outline-none text-slate-700 cursor-pointer ml-1"
                >
                  <option value="low">Eco (Low Steps)</option>
                  <option value="medium">Standard (Med Steps)</option>
                  <option value="high">Cinematic (Pro Steps)</option>
                </select>
              </div>
              <div className="text-right">
                <span className="font-mono text-slate-800 font-bold bg-white/40 px-1.5 py-0.5 rounded text-[11px]">
                  {activeMode.val}
                </span>
                <span className="text-[9px] text-slate-400 font-mono block mt-0.5">{activeMode.speed}</span>
              </div>
            </div>

            {/* Right side cost config */}
            <div className="flex items-center justify-between nm-inset-sm p-3 rounded-xl text-xs gap-3">
              <div className="flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-amber-500" />
                <span className="font-sans font-bold text-slate-500">Tier B:</span>
                <select 
                  value={qualityModeB} 
                  onChange={(e) => setQualityModeB(e.target.value as any)}
                  className="text-[11px] font-extrabold bg-transparent border-none outline-none text-slate-700 cursor-pointer ml-1"
                >
                  <option value="low">Eco (Low Steps)</option>
                  <option value="medium">Standard (Med Steps)</option>
                  <option value="high">Cinematic (Pro Steps)</option>
                </select>
              </div>
              <div className="text-right">
                <span className="font-mono text-slate-800 font-bold bg-white/40 px-1.5 py-0.5 rounded text-[11px]">
                  {activeModeB.val}
                </span>
                <span className="text-[9px] text-slate-400 font-mono block mt-0.5">{activeModeB.speed}</span>
              </div>
            </div>
          </div>

        </div>
      ) : (
        /* STANDARD SINGLE VIEW MODE */
        <>
          {/* Preset Sub-header bar */}
          <div className="py-2 flex items-center justify-between gap-3 mt-1">
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider pl-1">
              Aesthetic Preset
            </span>
            <div className="nm-inset-sm px-3 py-1 rounded-2xl flex items-center">
              <select
                value={selectedPreset.name}
                onChange={handlePresetSelect}
                disabled={isEditing}
                className="text-xs bg-transparent border-none outline-none text-slate-700 font-sans cursor-pointer max-w-[200px] font-bold disabled:opacity-50"
              >
                {STYLE_PRESETS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Editor / Text Area */}
          <div className="flex-1 flex flex-col mt-2.5">
            {isEditing ? (
              <textarea
                value={baseValue}
                onChange={handleChange}
                className="w-full flex-1 min-h-[110px] p-4 text-xs sm:text-sm font-mono text-slate-800 nm-inset rounded-[20px] outline-none border-none resize-y leading-relaxed"
                placeholder="Edit prompt details..."
              />
            ) : (
              <div className="w-full flex-1 min-h-[110px] p-4 text-xs sm:text-sm font-mono text-slate-800 nm-inset rounded-[20px] leading-relaxed select-all whitespace-pre-wrap break-words relative group">
                {selectedPreset !== STYLE_PRESETS[0] && selectedPreset.prepend && (
                  <span className="text-indigo-600 font-bold bg-indigo-50/70 rounded px-1 mr-1 animate-fade-in">
                    {selectedPreset.prepend}
                  </span>
                )}
                {baseValue}
                {selectedPreset !== STYLE_PRESETS[0] && selectedPreset.append && (
                  <span className="text-indigo-600 font-bold bg-indigo-50/70 rounded px-1 ml-1 animate-fade-in">
                    {selectedPreset.append}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Interactive Resource Estimator Block */}
          <div className="flex flex-col gap-3.5 mt-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              {/* Token count with indicator */}
              <div className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-sans text-slate-500 font-medium">
                  Est. Tokens: <strong className="font-mono text-slate-800 font-extrabold">{estimatedTokens}</strong>
                </span>
                <span className="text-[10px] font-mono text-slate-400 font-bold">
                  ({id === "flux" ? "T5-XXL" : id === "midjourney" || id === "sdxl" ? "CLIP v2" : "GPT-4"})
                </span>
              </div>

              {/* Warning badge if exceeding CLIP limit (77) for Stable Diffusion / Midjourney */}
              {showClipWarning && (
                <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] px-2 py-0.5 rounded-md animate-pulse">
                  <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                  <span>CLIP Limit Alert (&gt;77 tokens)</span>
                </div>
              )}
            </div>

            {showClipWarning && (
              <p className="text-[10px] text-amber-700/90 font-sans leading-normal bg-amber-50/40 p-2.5 rounded-xl border border-amber-100">
                Prompt length exceeds CLIP token threshold. Text after the first ~75-77 tokens has lower prompt influence and style retention.
              </p>
            )}

            {/* Quality Tiers Selector - Styled as a Segmented Control */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider pl-1">
                Generation Tier
              </label>
              <div className="nm-inset-sm p-1 rounded-2xl flex">
                {resourceData.modes.map((m) => {
                  const isSelected = qualityMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setQualityMode(m.id)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-xl text-center transition-all cursor-pointer ${
                        isSelected
                          ? "nm-flat-raised-sm text-slate-800"
                          : "bg-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {m.id === "low" ? "Eco" : m.id === "medium" ? "Standard" : "Max"}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Expected cost & latency summary row */}
            <div className="flex items-center justify-between border-t border-slate-200/50 pt-3 mt-1 flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-slate-600">
                <Coins className="w-3.5 h-3.5 text-amber-500 fill-amber-400/20" />
                <span className="font-sans font-semibold">Estimated Cost:</span>
                <strong className="font-mono text-slate-800 bg-white/45 nm-inset-sm px-2.5 py-0.5 rounded-lg text-[11px] font-extrabold">
                  {activeMode.val}
                </strong>
              </div>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 font-bold">
                <Zap className="w-3 h-3 text-yellow-500 shrink-0" />
                <span>{activeMode.speed}</span>
              </div>
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
};

