import { isCallsConfigured } from "../env";
import {
  DEFAULT_RECEPTIONIST_SETTINGS,
  MOCK_CALL_LOGS,
} from "./mocks/calls";
import type { CallRecord, ReceptionistSettings } from "./types";

export interface CallsAdapter {
  listCalls(): Promise<CallRecord[]>;
  getReceptionistSettings(): Promise<ReceptionistSettings>;
}

class DemoCallsAdapter implements CallsAdapter {
  async listCalls(): Promise<CallRecord[]> {
    return MOCK_CALL_LOGS;
  }

  async getReceptionistSettings(): Promise<ReceptionistSettings> {
    return DEFAULT_RECEPTIONIST_SETTINGS;
  }
}

export function getCallsAdapter(): CallsAdapter {
  if (isCallsConfigured()) {
    return new DemoCallsAdapter();
  }
  return new DemoCallsAdapter();
}
