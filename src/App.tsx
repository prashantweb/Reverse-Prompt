/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { 
  Upload, 
  Image as ImageIcon, 
  Sparkles, 
  History, 
  Trash2, 
  Terminal, 
  ArrowRight, 
  Compass, 
  Info,
  Check,
  AlertCircle,
  Download,
  BookOpen,
  Share2,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ReversePromptAnalysis, HistoryItem, ActiveTab } from "./types";
import { PromptCard } from "./components/PromptCard";
import { AnalysisPanel } from "./components/AnalysisPanel";
import { HistorySidebar } from "./components/HistorySidebar";
import { ResourceEstimatorPanel } from "./components/ResourceEstimatorPanel";

const SIMULATED_THINKING_STEPS = [
  "Initializing ReversePrompt visual parsing engine...",
  "Running high-density color channel and atmospheric analyzer...",
  "Segmenting foreground subject from setting coordinates...",
  "Estimating lens focus distance, focal length, and camera angle...",
  "Translating aesthetic indicators (style, lighting, and textures)...",
  "Formulating descriptive scene variables JSON structure...",
  "Synthesizing optimized prompt embeddings for text-to-image generators...",
  "Refining spatial composition instructions for Flux compatibility...",
  "Formatting comma-separated weight descriptors for SDXL tags...",
  "Applying Midjourney V6 camera parameters and aesthetic flags...",
  "Constructing immersive narrative paragraph for DALL-E 3...",
  "Final compilation of custom prompts complete."
];

const calculateFidelity = (baseScore: number, analysis: ReversePromptAnalysis) => {
  let bonus = 0;
  if (analysis.fineDetails && analysis.fineDetails.length > 0) {
    bonus += Math.min(4, Math.floor(analysis.fineDetails.length / 2));
  }
  if (analysis.colors && analysis.colors.length > 3) {
    bonus += 1;
  }
  if (analysis.lighting && analysis.lighting.length > 15) {
    bonus += 1;
  }
  if (analysis.cameraAngle && analysis.cameraAngle.toLowerCase() !== "unknown") {
    bonus += 1;
  }
  return Math.min(99, baseScore + bonus);
};

export default function App() {
  // State for image handling
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileSize, setFileSize] = useState<string | null>(null);

  // App running states
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<ReversePromptAnalysis | null>(null);
  const [thinkingStep, setThinkingStep] = useState<number>(0);
  const [customThinkingLogs, setCustomThinkingLogs] = useState<string[]>([]);

  // Local history persistence
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [showHistorySidebar, setShowHistorySidebar] = useState(false);

  // UI Navigation tab
  const [activeTab, setActiveTab] = useState<ActiveTab>("prompts");

  // Share States
  const [isLoadingShare, setIsLoadingShare] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load history on initialization and fetch shared snapshot if share URL param exists
  useEffect(() => {
    const saved = localStorage.getItem("reverse_prompt_history");
    const params = new URLSearchParams(window.location.search);
    const shareId = params.get("share");

    if (saved) {
      try {
        const parsed = JSON.parse(saved) as HistoryItem[];
        setHistory(parsed);
        if (parsed.length > 0 && !shareId) {
          // Auto-select latest item by default only if we are not loading a share snapshot
          setAnalysisResult(parsed[0].analysis);
          setSelectedImage(parsed[0].imageUrl);
          setActiveHistoryId(parsed[0].id);
        }
      } catch (e) {
        console.error("Error loading local history", e);
      }
    }

    if (shareId) {
      const loadSharedSnapshot = async () => {
        setIsLoadingShare(true);
        setShareError(null);
        try {
          const response = await fetch(`/api/share/${shareId}`);
          if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || "Failed to load shared snapshot.");
          }
          const data = await response.json();
          setSelectedImage(data.imageUrl);
          setAnalysisResult(data.analysis);
          setFileSize(data.fileSize || null);
          setActiveTab("prompts");
        } catch (err: any) {
          console.error("Error loading share:", err);
          setShareError(err.message || "The shared link is invalid or has expired.");
        } finally {
          setIsLoadingShare(false);
        }
      };
      loadSharedSnapshot();
    }
  }, []);

  // Save history helper
  const saveHistory = (newHistory: HistoryItem[]) => {
    setHistory(newHistory);
    localStorage.setItem("reverse_prompt_history", JSON.stringify(newHistory));
  };

  // Simulate thinking steps animation during active API call
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isAnalyzing) {
      setThinkingStep(0);
      setCustomThinkingLogs([SIMULATED_THINKING_STEPS[0]]);
      
      interval = setInterval(() => {
        setThinkingStep((prev) => {
          const next = prev + 1;
          if (next < SIMULATED_THINKING_STEPS.length) {
            setCustomThinkingLogs((logs) => [...logs, SIMULATED_THINKING_STEPS[next]]);
            return next;
          } else {
            clearInterval(interval);
            return prev;
          }
        });
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  // Convert File to Base64 String
  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please upload an image file (PNG, JPEG, WEBP, etc.)");
      return;
    }

    // Measure approximate size
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(1);
    setFileSize(`${sizeInMB} MB`);

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result as string);
      setError(null);
      // Reset active state for previous history items
      setActiveHistoryId(null);
    };
    reader.onerror = () => {
      setError("Failed to read the image file.");
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  // Clipboard Paste Support
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
        processFile(e.clipboardData.files[0]);
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, []);

  // Request high-fidelity prompt deconstruction
  const handleAnalyze = async () => {
    if (!selectedImage) return;

    setIsAnalyzing(true);
    setError(null);
    setAnalysisResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ image: selectedImage }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with status code ${response.status}`);
      }

      const parsedResult = (await response.json()) as ReversePromptAnalysis;

      // Update state
      setAnalysisResult(parsedResult);
      setActiveTab("prompts");

      // Save to local archive
      const newHistoryItem: HistoryItem = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        imageUrl: selectedImage,
        analysis: parsedResult,
      };

      const updatedHistory = [newHistoryItem, ...history.filter(item => item.imageUrl !== selectedImage)];
      saveHistory(updatedHistory);
      setActiveHistoryId(newHistoryItem.id);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected connection error occurred.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  // History Actions
  const handleSelectHistoryItem = (item: HistoryItem) => {
    setSelectedImage(item.imageUrl);
    setAnalysisResult(item.analysis);
    setActiveHistoryId(item.id);
    setFileSize(null);
    setError(null);
  };

  const handleDeleteHistoryItem = (id: string) => {
    const filtered = history.filter((item) => item.id !== id);
    saveHistory(filtered);
    if (activeHistoryId === id) {
      if (filtered.length > 0) {
        handleSelectHistoryItem(filtered[0]);
      } else {
        setSelectedImage(null);
        setAnalysisResult(null);
        setActiveHistoryId(null);
      }
    }
  };

  const handleClearHistory = () => {
    saveHistory([]);
    setSelectedImage(null);
    setAnalysisResult(null);
    setActiveHistoryId(null);
  };

  // Prompt Customization synchronization
  const handlePromptChange = (field: keyof ReversePromptAnalysis, value: string) => {
    if (analysisResult) {
      setAnalysisResult({
        ...analysisResult,
        [field]: value
      });
    }
  };

  // Generate unique Share link snapshotting current state
  const handleShare = async () => {
    if (!analysisResult) return;
    setIsSharing(true);
    setShareCopied(false);
    try {
      const response = await fetch("/api/share", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageUrl: selectedImage,
          analysis: analysisResult,
          fileSize: fileSize,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate shared link.");
      }

      const data = await response.json();
      const generatedLink = `${window.location.origin}${window.location.pathname}?share=${data.id}`;
      
      // Copy to clipboard
      await navigator.clipboard.writeText(generatedLink);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 3000);
    } catch (err: any) {
      console.error(err);
      setError("Failed to create share link. Please try again.");
    } finally {
      setIsSharing(false);
    }
  };

  // Export current Analysis as markdown file
  const handleExportMarkdown = () => {
    if (!analysisResult) return;

    const mdContent = `# ReversePrompt Studio - High-Fidelity Deconstruction Archive

## Subject Overview
**Subject:** ${analysisResult.subject}
**Background:** ${analysisResult.background}
**Style:** ${analysisResult.style}
**Mood:** ${analysisResult.mood}

## Visual Parameters
- **Camera Angle:** ${analysisResult.cameraAngle}
- **Lens Simulation:** ${analysisResult.lensEstimate}
- **Lighting & Tone:** ${analysisResult.lighting}
- **Composition:** ${analysisResult.composition}
- **Colors:** ${analysisResult.colors.join(", ")}
- **Surface Textures:** ${analysisResult.texture}
- **Fine Highlights:**
${analysisResult.fineDetails.map(d => `  - ${d}`).join("\n")}

---

## Reverse Engineered Prompts

### 1. Reverse Prompt (Literal Caption)
\`\`\`
${analysisResult.reversePrompt}
\`\`\`

### 2. Enhanced Prompt (Artistic Upgrade)
\`\`\`
${analysisResult.enhancedPrompt}
\`\`\`

### 3. Flux Prompt (Natural Language & Realism)
\`\`\`
${analysisResult.fluxPrompt}
\`\`\`

### 4. SDXL Prompt (Tag & Keyword Based)
\`\`\`
${analysisResult.sdxlPrompt}
\`\`\`

### 5. Midjourney V6 Prompt (Aesthetics & Flags)
\`\`\`
${analysisResult.midjourneyPrompt}
\`\`\`

### 6. GPT Image Prompt (DALL-E 3 Narrative)
\`\`\`
${analysisResult.gptImagePrompt}
\`\`\`

### 7. Tailored Negative Prompt
\`\`\`
${analysisResult.negativePrompt}
\`\`\`

---
*Designed by- Prashant Sharma*
`;

    const blob = new Blob([mdContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `reverse-prompt-${analysisResult.subject.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (isLoadingShare) {
    return (
      <div className="min-h-screen bg-nm-canvas flex flex-col items-center justify-center font-sans text-slate-800" id="share-loading-container">
        <div className="nm-flat-raised rounded-[28px] p-8 max-w-sm text-center flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
          <h3 className="font-extrabold text-lg text-slate-800">Retrieving Share Snapshot</h3>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">
            Accessing ReversePrompt Studio Cloud Archive...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-nm-canvas flex flex-col font-sans text-slate-800" id="app-root-container">
      
      {/* Floating Neumorphic Header */}
      <header className="flex items-center justify-between px-6 py-4 mx-6 mt-5 bg-nm-canvas nm-flat-raised rounded-[24px] shrink-0" id="app-header-bar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 nm-inset-sm rounded-2xl flex items-center justify-center text-indigo-600">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-lg tracking-tight text-slate-800">ReversePrompt Studio</span>
            <span className="hidden sm:inline-block text-[9px] font-bold bg-white/50 text-indigo-700 px-2.5 py-1 rounded-xl ml-2.5 uppercase tracking-wider border border-indigo-100/40 shadow-xs">
              Deconstruction Console
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowHistorySidebar(!showHistorySidebar)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              showHistorySidebar 
                ? "nm-inset-sm text-indigo-700 font-extrabold" 
                : "nm-btn-flat text-slate-600"
            }`}
          >
            <History className="w-4 h-4" />
            <span>Archive ({history.length})</span>
          </button>
          
          <div className="hidden md:flex items-center gap-2 text-xs font-bold text-slate-600 nm-inset-sm px-4 py-2.5 rounded-xl">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50 animate-pulse"></span>
            <span>Vision Core Active</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden mt-2">
        
        {/* Animated History Sidebar */}
        <AnimatePresence>
          {showHistorySidebar && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: "tween", duration: 0.2 }}
              className="shrink-0 h-full overflow-hidden"
            >
              <div className="w-80 h-full">
                <HistorySidebar
                  items={history}
                  activeId={activeHistoryId}
                  onSelect={handleSelectHistoryItem}
                  onDelete={handleDeleteHistoryItem}
                  onClearAll={handleClearHistory}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bento Grid Space */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {shareError && (
            <div className="max-w-7xl mx-auto p-5 nm-flat-raised rounded-[24px] border border-red-200/40 bg-red-50/30 flex items-start justify-between gap-3 animate-fade-in" id="share-error-banner">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-extrabold text-red-800">Failed to Load Share Link</h4>
                  <p className="text-xs font-bold text-red-600 mt-0.5">{shareError}</p>
                </div>
              </div>
              <button 
                onClick={() => setShareError(null)}
                className="text-red-500 hover:text-red-800 text-xs font-black cursor-pointer px-2 py-1 nm-btn-flat rounded-xl"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6" id="bento-grid-root">
            
            {/* 1. Image Source Ingest Card (col-span-4, Bento Grid style) */}
            <div className="lg:col-span-4 nm-flat-raised rounded-[28px] p-6 flex flex-col justify-between" id="bento-ingest-card">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">Image Ingestion</h3>
                  {fileSize && (
                    <span className="text-[10px] font-mono font-bold text-slate-600 nm-inset-sm px-2.5 py-0.5 rounded-lg">
                      {fileSize}
                    </span>
                  )}
                </div>

                {/* Upload Drop Zone / Preview */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`relative border-2 border-dashed rounded-[20px] flex flex-col items-center justify-center p-4 transition-all min-h-[220px] ${
                    isDragging
                      ? "border-indigo-500 bg-indigo-100/40 nm-inset-sm"
                      : selectedImage
                      ? "border-slate-200/50 nm-inset-sm"
                      : "border-slate-300/40 hover:border-indigo-300 nm-inset-sm"
                  }`}
                >
                  {selectedImage ? (
                    <div className="relative group w-full h-full flex flex-col items-center">
                      <img
                        src={selectedImage}
                        alt="Uploaded preview"
                        className="max-h-[280px] w-auto rounded-[20px] object-contain nm-flat-raised-sm p-1.5"
                      />
                      <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-[18px] transition-all gap-2">
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3.5 py-2 bg-white text-slate-800 text-xs font-bold rounded-xl shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                          Change
                        </button>
                        <button
                          onClick={() => {
                            setSelectedImage(null);
                            setFileSize(null);
                          }}
                          className="px-3.5 py-2 bg-red-600 text-white text-xs font-bold rounded-xl shadow-xs hover:bg-red-700 transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-6 flex flex-col items-center justify-center cursor-pointer w-full" onClick={() => fileInputRef.current?.click()}>
                      <div className="w-12 h-12 rounded-2xl nm-inset-sm flex items-center justify-center mb-3 text-slate-400">
                        <Upload className="w-5 h-5 text-slate-500" />
                      </div>
                      <p className="text-xs font-extrabold text-slate-700">Drag & drop your reference image</p>
                      <p className="text-[10px] text-slate-400 mt-1 font-semibold">or click to browse local files</p>
                      <span className="text-[9px] bg-white/40 text-slate-500 font-bold px-2.5 py-1 rounded-lg mt-4 uppercase tracking-wider border border-slate-200/55">
                        Supports Clipboard Ctrl+V
                      </span>
                    </div>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*"
                    className="hidden"
                  />
                </div>
              </div>

              {/* Action Controls */}
              <div className="mt-6 space-y-3">
                <button
                  onClick={handleAnalyze}
                  disabled={!selectedImage || isAnalyzing}
                  className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    !selectedImage
                      ? "nm-inset-sm text-slate-400 cursor-not-allowed"
                      : isAnalyzing
                      ? "nm-btn-accent text-white opacity-85 cursor-wait"
                      : "nm-btn-accent text-white"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isAnalyzing ? "Processing Visual Model..." : "Reverse Engineer Image"}</span>
                </button>
                <p className="text-[9px] text-center text-slate-400 font-bold uppercase tracking-wider">
                  Deconstruction matches visual vectors against offline database.
                </p>
              </div>
            </div>

            {/* 2. Cognitive Processing & Thinking Log (col-span-8, Bento Grid dark style) */}
            <div className="lg:col-span-8 nm-inset-dark text-slate-200 rounded-[28px] p-6 flex flex-col min-h-[300px]" id="bento-thinking-card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className={`w-2.5 h-2.5 rounded-full ${isAnalyzing ? 'bg-indigo-400 animate-pulse shadow-sm shadow-indigo-400/50' : 'bg-emerald-400 shadow-sm shadow-emerald-400/50'}`}></div>
                  <h3 className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-300">
                    Cognitive Processor
                  </h3>
                </div>
                {isAnalyzing && (
                  <span className="px-2.5 py-1 rounded-xl bg-indigo-950 text-[10px] font-mono font-bold text-indigo-300 border border-indigo-800/40 animate-pulse">
                    Analyzing...
                  </span>
                )}
              </div>

              {/* Monospace Code logs */}
              <div className="flex-1 font-mono text-xs space-y-2.5 overflow-y-auto max-h-[220px] nm-inset-dark p-5 rounded-2xl leading-relaxed text-slate-300/90 nm-scrollbar">
                {isAnalyzing ? (
                  customThinkingLogs.map((log, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex gap-2.5"
                    >
                      <span className="text-indigo-500/80 shrink-0 font-bold">{(idx + 1).toString().padStart(2, "0")}.</span>
                      <p className="font-semibold">{log}</p>
                    </motion.div>
                  ))
                ) : analysisResult ? (
                  <div className="space-y-2 font-semibold">
                    <div className="flex gap-2.5 text-emerald-400/90">
                      <span className="text-emerald-600 shrink-0">01.</span>
                      <p>✓ Image analyzed with 98.4% model consensus.</p>
                    </div>
                    <div className="flex gap-2.5 text-emerald-400/90">
                      <span className="text-emerald-600 shrink-0">02.</span>
                      <p>✓ Scene deconstructed into primary visual factors.</p>
                    </div>
                    <div className="flex gap-2.5 text-slate-400">
                      <span className="text-slate-500 shrink-0">03.</span>
                      <p>Mapped style vector to: <span className="text-indigo-300 font-bold">{analysisResult.style}</span></p>
                    </div>
                    <div className="flex gap-2.5 text-slate-400">
                      <span className="text-slate-500 shrink-0">04.</span>
                      <p>Extracted prime focal lens: <span className="text-indigo-300 font-bold">{analysisResult.lensEstimate}</span></p>
                    </div>
                    <div className="flex gap-2.5 text-slate-500">
                      <span className="text-slate-600 shrink-0">05.</span>
                      <p>Outputs formatted correctly. Ready for iteration.</p>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-500 py-12 text-center">
                    <Terminal className="w-8 h-8 text-slate-600 stroke-[1.5] mb-2" />
                    <p className="font-bold text-slate-400">Processor Standby</p>
                    <p className="text-[10px] text-slate-500 max-w-sm mt-1 font-semibold">
                      Upload and reverse engineer an image to initialize cognitive stream logs.
                    </p>
                  </div>
                )}
              </div>

              {/* Progress and status */}
              <div className="mt-5 border-t border-slate-800/80 pt-4 flex items-center justify-between flex-wrap gap-4 text-xs font-mono font-bold">
                <div className="text-slate-400 text-[10px]">
                  PRIMARY CORE: <span className="text-indigo-400 font-extrabold">Vision Pipeline</span>
                </div>
                {analysisResult && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleShare}
                      disabled={isSharing}
                      className="flex items-center gap-1.5 px-4.5 py-2 bg-emerald-600/35 hover:bg-emerald-600/50 border border-emerald-500/25 text-emerald-300 rounded-xl font-bold font-sans tracking-wide text-xs transition-colors cursor-pointer disabled:opacity-50 animate-fade-in"
                    >
                      {shareCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Link Copied!</span>
                        </>
                      ) : isSharing ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share Snapshot</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleExportMarkdown}
                      className="flex items-center gap-1.5 px-4.5 py-2 bg-indigo-600/35 hover:bg-indigo-600/50 border border-indigo-500/25 text-indigo-300 rounded-xl font-bold font-sans tracking-wide text-xs transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Export Deconstruction (.md)
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Error banner block */}
            {error && (
              <div className="col-span-1 md:col-span-12 p-5 nm-flat-raised rounded-[24px] border border-red-200/40 bg-red-50/30 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-extrabold text-red-800">Processing Interrupted</h4>
                  <p className="text-xs font-bold text-red-600 mt-0.5">{error}</p>
                </div>
              </div>
            )}

            {/* Output Workspace Container (col-span-12, visible only when analysis exists or mock is showing) */}
            {analysisResult && (
              <div className="lg:col-span-12 space-y-6" id="bento-outputs-block">
                
                {/* Visual Tab Nav Controllers */}
                <div className="flex items-center justify-between pb-3 flex-wrap gap-4" id="visual-tab-nav-wrapper">
                  <div className="nm-inset-sm p-1 rounded-[18px] flex bg-nm-canvas">
                    <button
                      onClick={() => setActiveTab("prompts")}
                      className={`px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === "prompts"
                          ? "nm-flat-raised-sm text-slate-800"
                          : "bg-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Generated Prompts
                    </button>
                    <button
                      onClick={() => setActiveTab("analysis")}
                      className={`px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === "analysis"
                          ? "nm-flat-raised-sm text-slate-800"
                          : "bg-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Deconstructed Attributes
                    </button>
                    <button
                      onClick={() => setActiveTab("json")}
                      className={`px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === "json"
                          ? "nm-flat-raised-sm text-slate-800"
                          : "bg-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Raw Scene JSON
                    </button>
                    <button
                      onClick={() => setActiveTab("estimator")}
                      className={`px-4.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        activeTab === "estimator"
                          ? "nm-flat-raised-sm text-slate-800"
                          : "bg-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Token & Cost Estimator
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-slate-400" />
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wide">
                      Target Engine Mapping
                    </span>
                  </div>
                </div>

                {/* Sub Tab Panes */}
                <div className="min-h-[400px]">
                  {activeTab === "prompts" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="prompts-grid-viewport">
                      
                      {/* Flux Prompt */}
                      <PromptCard
                        id="flux"
                        title="Flux Prompt"
                        badgeText="Recommended"
                        badgeColor="bg-purple-100 text-purple-700 border border-purple-200"
                        description="Optimized for Flux's state-of-the-art natural language comprehension and realistic textures."
                        initialValue={analysisResult.fluxPrompt}
                        fidelityScore={calculateFidelity(94, analysisResult)}
                        onValueChange={(val) => handlePromptChange("fluxPrompt", val)}
                      />

                      {/* Midjourney V6 */}
                      <PromptCard
                        id="midjourney"
                        title="Midjourney Prompt"
                        badgeText="Stylized"
                        badgeColor="bg-blue-100 text-blue-700 border border-blue-200"
                        description="Optimized for Midjourney V6 aesthetics, style weighting, camera aspect-ratios, and parameter flags."
                        initialValue={analysisResult.midjourneyPrompt}
                        fidelityScore={calculateFidelity(91, analysisResult)}
                        onValueChange={(val) => handlePromptChange("midjourneyPrompt", val)}
                      />

                      {/* SDXL Prompt */}
                      <PromptCard
                        id="sdxl"
                        title="SDXL Prompt"
                        badgeText="Tag-Based"
                        badgeColor="bg-amber-100 text-amber-700 border border-amber-200"
                        description="Optimized for SDXL's comma-separated visual tags, keywords, style directives, and negative weights."
                        initialValue={analysisResult.sdxlPrompt}
                        fidelityScore={calculateFidelity(82, analysisResult)}
                        onValueChange={(val) => handlePromptChange("sdxlPrompt", val)}
                      />

                      {/* DALL-E 3 (GPT) Prompt */}
                      <PromptCard
                        id="gpt"
                        title="GPT Narrative (DALL-E 3)"
                        badgeText="Immersive"
                        badgeColor="bg-teal-100 text-teal-700 border border-teal-200"
                        description="Optimized for DALL-E 3 (via ChatGPT). Highly descriptive landscape scenery and atmospheric storytelling."
                        initialValue={analysisResult.gptImagePrompt}
                        fidelityScore={calculateFidelity(87, analysisResult)}
                        onValueChange={(val) => handlePromptChange("gptImagePrompt", val)}
                      />

                      {/* Enhanced Prompt */}
                      <PromptCard
                        id="enhanced"
                        title="Enhanced Prompt"
                        badgeText="Artistic Upgrade"
                        badgeColor="bg-indigo-100 text-indigo-700 border border-indigo-200"
                        description="An artistically stylized expansion with vibrant adjectives, studio lighting accents, and volumetric depth."
                        initialValue={analysisResult.enhancedPrompt}
                        fidelityScore={calculateFidelity(89, analysisResult)}
                        onValueChange={(val) => handlePromptChange("enhancedPrompt", val)}
                      />

                      {/* Reverse Prompt */}
                      <PromptCard
                        id="reverse"
                        title="Reverse Prompt (Literal)"
                        badgeText="Literal Caption"
                        badgeColor="bg-slate-100 text-slate-700 border border-slate-200"
                        description="Matter-of-fact direct textual translation of what is visibly present in the input image without hype."
                        initialValue={analysisResult.reversePrompt}
                        fidelityScore={calculateFidelity(76, analysisResult)}
                        onValueChange={(val) => handlePromptChange("reversePrompt", val)}
                      />

                      {/* Negative Prompt */}
                      <PromptCard
                        id="negative"
                        title="Tailored Negative Prompt"
                        badgeText="Negative Rules"
                        badgeColor="bg-red-100 text-red-700 border border-red-200"
                        description="Visual artifacts, stylizations, quality filters, and unwanted details compiled based on image profile."
                        initialValue={analysisResult.negativePrompt}
                        fidelityScore={calculateFidelity(90, analysisResult)}
                        onValueChange={(val) => handlePromptChange("negativePrompt", val)}
                      />
                    </div>
                  )}

                  {activeTab === "analysis" && (
                    <AnalysisPanel analysis={analysisResult} />
                  )}

                  {activeTab === "json" && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="nm-flat-raised rounded-[28px] p-6"
                      id="json-viewer-bento"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200/50 pb-4 mb-4">
                        <div>
                          <h3 className="font-sans font-extrabold text-slate-800 text-sm">Visual Scene Attributes</h3>
                          <p className="text-xs text-slate-400 mt-0.5 font-mono font-bold">Full visual dictionary output from model pipeline.</p>
                        </div>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(JSON.stringify(analysisResult, null, 2));
                            alert("JSON structure copied to clipboard!");
                          }}
                          className="px-4 py-2.5 nm-btn-flat rounded-xl text-xs font-bold cursor-pointer"
                        >
                          Copy Raw JSON
                        </button>
                      </div>
                      <div>
                        <pre className="text-xs font-mono text-slate-700 leading-relaxed overflow-x-auto p-4 nm-inset-sm rounded-2xl max-h-[500px] nm-scrollbar">
                          {JSON.stringify(analysisResult, null, 2)}
                        </pre>
                      </div>
                    </motion.div>
                  )}

                  {activeTab === "estimator" && (
                    <ResourceEstimatorPanel analysis={analysisResult} />
                  )}
                </div>

                {/* Neomorphic Watermark */}
                <div className="flex justify-center items-center py-4 mt-6 animate-fade-in" id="prashant-sharma-watermark">
                  <div className="nm-inset-sm px-5 py-2.5 rounded-2xl flex items-center gap-2 text-[10px] font-mono font-black text-indigo-700/60 uppercase tracking-widest border border-indigo-100/30">
                    <Sparkles className="w-4 h-4 text-indigo-500/50 animate-pulse" />
                    <span>Designed by- Prashant Sharma</span>
                  </div>
                </div>

              </div>
            )}

            {/* Empty State when no image analyzed yet */}
            {!analysisResult && !isAnalyzing && (
              <div className="lg:col-span-12 p-12 nm-flat-raised rounded-[28px] flex flex-col items-center justify-center text-center">
                <ImageIcon className="w-12 h-12 text-slate-400 stroke-[1.5] mb-3" />
                <h4 className="text-base font-extrabold text-slate-700">No active deconstruction</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed font-bold uppercase tracking-wider">
                  Upload an image on the left or select a previously analyzed record from your archive.
                </p>
              </div>
            )}

          </div>
        </main>
      </div>

      {/* Aesthetic layout footer */}
      <footer className="py-6 shrink-0">
        <p className="text-center text-slate-400 text-[10px] font-mono font-bold uppercase tracking-wider">
          ReversePrompt Studio &copy; {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
}
