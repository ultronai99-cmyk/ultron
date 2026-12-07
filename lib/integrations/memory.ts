import { isSupabaseConfigured } from "../env";
import { MOCK_MEMORIES, MOCK_MEMORY_SUGGESTIONS } from "./mocks/memory";
import type { MemoryItem, MemorySuggestion } from "./types";

export interface MemoryAdapter {
  listMemories(): Promise<MemoryItem[]>;
  listSuggestions(): Promise<MemorySuggestion[]>;
}

class LocalMemoryAdapter implements MemoryAdapter {
  async listMemories(): Promise<MemoryItem[]> {
    return MOCK_MEMORIES;
  }

  async listSuggestions(): Promise<MemorySuggestion[]> {
    return MOCK_MEMORY_SUGGESTIONS;
  }
}

export function getMemoryAdapter(): MemoryAdapter {
  if (isSupabaseConfigured()) {
    return new LocalMemoryAdapter();
  }
  return new LocalMemoryAdapter();
}
