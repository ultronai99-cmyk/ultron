import { isGoogleConfigured } from "../env";
import {
  buildMockScript,
  getMockAnalytics,
  MOCK_CHANNEL_STATS,
  MOCK_COMMENTS,
  MOCK_IDEAS,
  MOCK_VIDEOS,
} from "./mocks/youtube";
import type {
  AnalyticsRange,
  ScriptLabOutput,
  VideoIdea,
  YouTubeAnalyticsSummary,
  YouTubeChannelStats,
  YouTubeComment,
  YouTubeVideo,
} from "./types";

export interface YouTubeAdapter {
  getChannelStats(): Promise<YouTubeChannelStats>;
  getAnalytics(range: AnalyticsRange): Promise<YouTubeAnalyticsSummary>;
  listRecentVideos(): Promise<YouTubeVideo[]>;
  listComments(): Promise<YouTubeComment[]>;
  generateIdeas(trendTopic?: string): Promise<VideoIdea[]>;
  buildScript(ideaTitle: string, length?: string): Promise<ScriptLabOutput>;
}

class DemoYouTubeAdapter implements YouTubeAdapter {
  async getChannelStats(): Promise<YouTubeChannelStats> {
    return MOCK_CHANNEL_STATS;
  }

  async getAnalytics(range: AnalyticsRange): Promise<YouTubeAnalyticsSummary> {
    return getMockAnalytics(range);
  }

  async listRecentVideos(): Promise<YouTubeVideo[]> {
    return MOCK_VIDEOS;
  }

  async listComments(): Promise<YouTubeComment[]> {
    return MOCK_COMMENTS;
  }

  async generateIdeas(trendTopic?: string): Promise<VideoIdea[]> {
    if (!trendTopic?.trim()) return MOCK_IDEAS;
    const topic = trendTopic.trim();
    return [
      {
        id: `idea-custom-${Date.now()}`,
        title: `The Untold Mystery Behind ${topic}: What Most Creators Missed`,
        hook: `Everyone is talking about ${topic} this week — but one buried timeline detail flips the entire story upside down.`,
        angle: `Tailored to "${topic}" in Beyond The Unknown's investigative documentary style.`,
        estimatedPotential: "Breakout",
      },
      ...MOCK_IDEAS,
    ];
  }

  async buildScript(ideaTitle: string, length?: string): Promise<ScriptLabOutput> {
    return buildMockScript(ideaTitle, length);
  }
}

export function getYouTubeAdapter(): YouTubeAdapter {
  // Phase 4 wires live YouTube Data + Analytics APIs when OAuth session + keys are active.
  if (isGoogleConfigured()) {
    return new DemoYouTubeAdapter();
  }
  return new DemoYouTubeAdapter();
}
