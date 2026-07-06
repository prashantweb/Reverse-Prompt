/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ReversePromptAnalysis {
  subject: string;
  objects: string[];
  pose: string;
  clothing: string;
  cameraAngle: string;
  lensEstimate: string;
  lighting: string;
  composition: string;
  colors: string[];
  background: string;
  materials: string[];
  mood: string;
  style: string;
  texture: string;
  fineDetails: string[];
  
  // Prompt outputs
  reversePrompt: string;
  enhancedPrompt: string;
  negativePrompt: string;
  fluxPrompt: string;
  sdxlPrompt: string;
  midjourneyPrompt: string;
  gptImagePrompt: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  imageUrl: string; // Base64 data url
  analysis: ReversePromptAnalysis;
}

export type ActiveTab = 'prompts' | 'analysis' | 'json' | 'estimator';
