/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { ReversePromptAnalysis } from "../types";
import { 
  Camera, 
  Layers, 
  Compass, 
  Palette, 
  Sun, 
  Sparkles, 
  Shirt, 
  Cpu, 
  Smile, 
  Boxes 
} from "lucide-react";
import { motion } from "motion/react";

interface AnalysisPanelProps {
  analysis: ReversePromptAnalysis;
}

export const AnalysisPanel: React.FC<AnalysisPanelProps> = ({ analysis }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6" id="analysis-panel-container">
      
      {/* Subject and Style Hero Section */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="md:col-span-8 nm-flat-raised rounded-[28px] p-6 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="p-2 nm-inset-sm rounded-xl text-indigo-600">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Primary Deconstruction</span>
          </div>
          <h3 className="font-sans font-extrabold text-slate-800 text-lg md:text-xl tracking-tight leading-snug">
            {analysis.subject}
          </h3>
          <p className="text-slate-600 text-sm mt-4 font-sans leading-relaxed nm-inset-sm p-4 rounded-2xl">
            <span className="font-bold text-slate-800">Setting & Backdrop:</span> {analysis.background}
          </p>
        </div>

        <div className="mt-6 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="nm-inset-sm p-3.5 rounded-2xl">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Artistic Style</span>
            <span className="text-xs font-bold text-indigo-700 bg-white/50 px-3 py-1 rounded-lg inline-block border border-indigo-100">
              {analysis.style}
            </span>
          </div>
          <div className="nm-inset-sm p-3.5 rounded-2xl">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Atmospheric Mood</span>
            <span className="text-xs font-bold text-slate-700 bg-white/50 px-3 py-1 rounded-lg inline-block border border-slate-200">
              {analysis.mood}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Camera and Lens Parameters */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="md:col-span-4 nm-flat-raised rounded-[28px] p-6 flex flex-col justify-between"
      >
        <div className="flex items-center gap-2 mb-4">
          <span className="p-2 nm-inset-sm rounded-xl text-slate-700">
            <Camera className="w-4 h-4" />
          </span>
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Camera Simulation</span>
        </div>
        
        <div className="space-y-4 flex-1 flex flex-col justify-center">
          <div className="nm-inset-sm p-3 rounded-xl">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Camera Angle</span>
            <p className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5">{analysis.cameraAngle}</p>
          </div>
          
          <div className="nm-inset-sm p-3 rounded-xl">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Lens & Focus Estimate</span>
            <p className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5">{analysis.lensEstimate}</p>
          </div>

          <div className="nm-inset-sm p-3 rounded-xl">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Composition</span>
            <p className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5">{analysis.composition}</p>
          </div>
        </div>
      </motion.div>

      {/* Lighting and Color Palette */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="md:col-span-6 nm-flat-raised rounded-[28px] p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <span className="p-2 nm-inset-sm rounded-xl text-amber-600">
            <Sun className="w-4 h-4" />
          </span>
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Lighting & Tone</span>
        </div>
        <p className="text-xs sm:text-sm font-medium text-slate-700 leading-relaxed nm-inset-sm p-4 rounded-2xl mb-5">
          {analysis.lighting}
        </p>

        <div>
          <div className="flex items-center gap-2 mb-3">
            <Palette className="w-4 h-4 text-slate-400" />
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Color Palette</span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {analysis.colors.map((color, idx) => (
              <span 
                key={idx}
                className="text-xs font-mono px-3.5 py-2 nm-inset-sm text-slate-700 rounded-xl flex items-center gap-2 font-bold"
              >
                <span className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-2xs shrink-0" style={{ backgroundColor: color.toLowerCase() }} />
                {color}
              </span>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Detailed Variables */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="md:col-span-6 nm-flat-raised rounded-[28px] p-6 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center gap-2 mb-4">
            <span className="p-2 nm-inset-sm rounded-xl text-indigo-600">
              <Layers className="w-4 h-4" />
            </span>
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Material & Pose Profiles</span>
          </div>

          <div className="space-y-4">
            <div>
              <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block mb-2 pl-1">Detected Objects & Assets</span>
              <div className="flex flex-wrap gap-2">
                {analysis.objects.map((obj, i) => (
                  <span key={i} className="text-xs font-bold text-slate-700 nm-inset-sm px-3 py-1.5 rounded-xl">
                    {obj}
                  </span>
                ))}
              </div>
            </div>

            <div className="nm-inset-sm p-3 rounded-xl">
              <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">Pose / Layout Detail</span>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 mt-0.5">{analysis.pose}</p>
            </div>

            {analysis.clothing && (
              <div className="nm-inset-sm p-3 rounded-xl">
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block mb-1">Attire & Clothing</span>
                <p className="text-xs sm:text-sm font-semibold text-slate-700">{analysis.clothing}</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Textures and Fine Micro Details */}
      <motion.div 
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="md:col-span-12 nm-flat-raised rounded-[28px] p-6"
      >
        <div className="flex items-center gap-2 mb-4">
          <span className="p-2 nm-inset-sm rounded-xl text-indigo-600">
            <Cpu className="w-4 h-4" />
          </span>
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Surface Textures & Micro Details</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="nm-inset-sm p-4 rounded-2xl">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block mb-2 pl-1">Global Rendering Texture</span>
            <p className="text-xs sm:text-sm font-semibold text-slate-700 leading-relaxed">
              {analysis.texture}
            </p>
          </div>

          <div className="nm-inset-sm p-4 rounded-2xl">
            <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block mb-2.5 pl-1">Intricate Scene Highlights</span>
            <ul className="space-y-2">
              {analysis.fineDetails.map((detail, idx) => (
                <li key={idx} className="text-xs font-bold text-slate-700 flex items-start gap-2">
                  <span className="text-indigo-500 font-bold mt-0.5">•</span>
                  <span>{detail}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.div>

    </div>
  );
};
