"use client";

import React, { useState } from "react";
import {
  Brain,
  Check,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { ScreenCard } from "@/components/ultron/ScreenCard";
import { StepChip } from "@/components/ultron/StepChip";
import { UltronButton } from "@/components/ultron/UltronButton";
import { useUltron } from "@/components/ultron/UltronProvider";
import type { MemoryItem } from "@/lib/integrations/types";
import { cn } from "@/lib/utils";

export default function MemoryPage() {
  const {
    settings,
    updateSetting,
    memories,
    suggestions,
    addMemory,
    updateMemory,
    deleteMemory,
    acceptSuggestion,
    dismissSuggestion,
  } = useUltron();

  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [newCategory, setNewCategory] =
    useState<MemoryItem["category"]>("Preference");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editKey, setEditKey] = useState("");
  const [editValue, setEditValue] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKey.trim() || !newValue.trim()) return;
    addMemory(newKey, newValue, newCategory);
    setNewKey("");
    setNewValue("");
  };

  return (
    <div className="space-y-6">
      <ScreenCard
        urlOrTitle="memory.ultron.local · context vault"
        mode="LOCAL"
        stepLabel="MEMORY · 06 / 08"
        headerRight={
          <button
            type="button"
            onClick={() =>
              updateSetting("longTermMemory", !settings.longTermMemory)
            }
            className="inline-flex items-center gap-2 rounded-full border border-[#E3E6EF] bg-white px-3 py-1 text-xs font-semibold text-[#0E1424] cursor-pointer"
          >
            <span>Long-term Memory</span>
            <span
              className={cn(
                "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                settings.longTermMemory ? "bg-[#FF7A1A]" : "bg-[#CBD5E1]"
              )}
            >
              <span
                className={cn(
                  "inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform",
                  settings.longTermMemory ? "translate-x-4.5" : "translate-x-1"
                )}
              />
            </span>
          </button>
        }
      >
        {/* Auto-suggested Memories */}
        {suggestions.length > 0 && (
          <div className="mb-5 rounded-2xl border border-[#FF7A1A]/35 bg-[#FF7A1A]/10 p-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#FF7A1A]" />
              <h2 className="font-heading text-sm font-bold text-[#0E1424]">
                Suggested Memories from Recent Chats — Save this?
              </h2>
            </div>

            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {suggestions.map((sug) => (
                <div
                  key={sug.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E3E6EF] bg-white p-3.5"
                >
                  <div>
                    <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF7A1A]">
                      {sug.key}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-[#0E1424]">
                      {sug.value}
                    </p>
                    <p className="mt-1 text-[11px] text-[#64748B]">
                      {sug.reason}
                    </p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <UltronButton
                      size="sm"
                      variant="primary"
                      onClick={() => acceptSuggestion(sug.id)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save
                    </UltronButton>
                    <UltronButton
                      size="sm"
                      variant="secondary"
                      onClick={() => dismissSuggestion(sug.id)}
                    >
                      <X className="h-3.5 w-3.5" />
                      Dismiss
                    </UltronButton>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Memory Form */}
        <form
          onSubmit={handleAdd}
          className="mb-5 grid gap-2.5 rounded-2xl border border-[#E3E6EF] bg-white p-4 sm:grid-cols-12"
        >
          <input
            type="text"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            placeholder="Key (e.g. Editing style)"
            className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424] sm:col-span-3"
          />
          <input
            type="text"
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            placeholder="Value (e.g. Fast-paced B-roll every 6 seconds)"
            className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424] sm:col-span-5"
          />
          <select
            value={newCategory}
            onChange={(e) =>
              setNewCategory(e.target.value as MemoryItem["category"])
            }
            className="rounded-xl border border-[#E3E6EF] bg-[#F7F8FC] px-3 py-2 text-sm text-[#0E1424] sm:col-span-2"
          >
            <option value="Profile">Profile</option>
            <option value="Channel">Channel</option>
            <option value="Preference">Preference</option>
            <option value="Style">Style</option>
          </select>
          <UltronButton type="submit" variant="primary" className="sm:col-span-2">
            <Plus className="h-4 w-4" />
            Save Chip
          </UltronButton>
        </form>

        {/* Memory Chips Grid */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {memories.map((mem) => {
            const isEditing = editingId === mem.id;
            return (
              <div
                key={mem.id}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border border-[#E3E6EF] bg-white p-4 transition-opacity",
                  !settings.longTermMemory && "opacity-55"
                )}
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editKey}
                      onChange={(e) => setEditKey(e.target.value)}
                      className="w-full rounded-lg border border-[#E3E6EF] bg-[#F7F8FC] px-2.5 py-1.5 font-mono text-xs font-bold"
                    />
                    <textarea
                      rows={2}
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="w-full rounded-lg border border-[#E3E6EF] bg-[#F7F8FC] px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex gap-2">
                      <UltronButton
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          updateMemory(mem.id, editKey, editValue);
                          setEditingId(null);
                        }}
                      >
                        Save
                      </UltronButton>
                      <UltronButton
                        size="sm"
                        variant="secondary"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </UltronButton>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <StepChip label={mem.key} variant="cyan" />
                        <span className="font-mono text-[10px] uppercase text-[#64748B]">
                          {mem.category}
                        </span>
                      </div>
                      <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#0E1424]">
                        {mem.value}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E3E6EF] pt-2.5">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#64748B]">
                        <Brain className="h-3 w-3 text-[#FF7A1A]" />
                        {mem.createdAt}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(mem.id);
                            setEditKey(mem.key);
                            setEditValue(mem.value);
                          }}
                          className="rounded-full p-1.5 text-[#64748B] hover:bg-[#F7F8FC] hover:text-[#0E1424] cursor-pointer"
                          aria-label={`Edit ${mem.key}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMemory(mem.id)}
                          className="rounded-full p-1.5 text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                          aria-label={`Delete ${mem.key}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </ScreenCard>
    </div>
  );
}
