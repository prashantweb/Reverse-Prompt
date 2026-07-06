/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { HistoryItem } from "../types";
import { Search, Trash2, Calendar, FolderOpen, Image } from "lucide-react";

interface HistorySidebarProps {
  items: HistoryItem[];
  activeId: string | null;
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export const HistorySidebar: React.FC<HistorySidebarProps> = ({
  items,
  activeId,
  onSelect,
  onDelete,
  onClearAll,
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredItems = items.filter((item) => {
    const s = searchQuery.toLowerCase();
    return (
      item.analysis.subject.toLowerCase().includes(s) ||
      item.analysis.style.toLowerCase().includes(s) ||
      item.analysis.mood.toLowerCase().includes(s)
    );
  });

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) + 
           " - " + 
           date.toLocaleDateString([], { month: "short", day: "numeric" });
  };

  return (
    <div className="flex flex-col h-full bg-nm-canvas font-sans shadow-lg border-r border-slate-200/50" id="history-sidebar">
      {/* Search Header */}
      <div className="p-5 flex flex-col gap-3.5 bg-nm-canvas">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 nm-inset-sm rounded-lg text-slate-600">
              <FolderOpen className="w-4 h-4" />
            </span>
            <h2 className="font-extrabold text-slate-800 text-sm tracking-tight">Studio Archive</h2>
          </div>
          {items.length > 0 && (
            <button
              onClick={() => {
                if (confirm("Are you sure you want to clear your local history?")) {
                  onClearAll();
                }
              }}
              className="text-xs text-red-600 hover:text-red-700 font-bold hover:underline transition-all cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search saved analysis..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-4 py-2.5 nm-inset-sm rounded-xl focus:outline-hidden text-slate-800 font-bold"
          />
        </div>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-y-auto space-y-1 p-2">
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => {
            const isActive = item.id === activeId;
            return (
              <div
                key={item.id}
                className={`relative group flex gap-3 p-3.5 cursor-pointer transition-all rounded-2xl mx-1 my-2 ${
                  isActive ? "nm-inset-sm" : "nm-btn-flat"
                }`}
                onClick={() => onSelect(item)}
                id={`history-item-${item.id}`}
              >
                {/* Thumbnail */}
                <div className="w-12 h-12 rounded-xl nm-inset-sm overflow-hidden flex-shrink-0 relative p-0.5">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.analysis.subject}
                      className="w-full h-full object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <Image className="w-5 h-5" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 pr-6">
                  <h4 className="text-xs font-extrabold text-slate-800 truncate tracking-tight mb-0.5">
                    {item.analysis.subject}
                  </h4>
                  <p className="text-[10px] text-slate-500 font-semibold truncate mb-1">
                    {item.analysis.style} • {item.analysis.mood}
                  </p>
                  <div className="flex items-center gap-1 text-[9px] text-slate-400 font-mono font-bold">
                    <Calendar className="w-3 h-3" />
                    <span>{formatTime(item.timestamp)}</span>
                  </div>
                </div>

                {/* Delete button (visible on hover) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item.id);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 nm-btn-danger-flat rounded-xl text-red-700 hover:text-red-800 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                  title="Remove from archive"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center flex flex-col items-center justify-center h-48 text-slate-400">
            <FolderOpen className="w-8 h-8 text-slate-300 stroke-[1.5] mb-2" />
            <p className="text-xs font-semibold text-slate-500">No records found</p>
            <p className="text-[10px] text-slate-400 mt-1 max-w-[160px] mx-auto leading-relaxed font-medium">
              {items.length === 0 
                ? "Upload and analyze an image to start archiving your reverse prompts."
                : "Try a different search term to find previous deconstructions."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
