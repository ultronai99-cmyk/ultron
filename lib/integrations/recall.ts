import { isRecallConfigured } from "../env";
import { MOCK_MEETING_RECORDS } from "./mocks/recall";
import type { MeetingRecord } from "./types";

export interface RecallAdapter {
  listMeetingRecords(): Promise<MeetingRecord[]>;
}

class DemoRecallAdapter implements RecallAdapter {
  async listMeetingRecords(): Promise<MeetingRecord[]> {
    return MOCK_MEETING_RECORDS;
  }
}

export function getRecallAdapter(): RecallAdapter {
  if (isRecallConfigured()) {
    return new DemoRecallAdapter();
  }
  return new DemoRecallAdapter();
}
