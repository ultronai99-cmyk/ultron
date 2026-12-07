import { isGoogleConfigured } from "../env";
import { MOCK_CALENDAR_EVENTS } from "./mocks/calendar";
import type { CalendarEvent } from "./types";

export interface CalendarAdapter {
  listEvents(): Promise<CalendarEvent[]>;
}

class DemoCalendarAdapter implements CalendarAdapter {
  async listEvents(): Promise<CalendarEvent[]> {
    return MOCK_CALENDAR_EVENTS;
  }
}

export function getCalendarAdapter(): CalendarAdapter {
  if (isGoogleConfigured()) {
    return new DemoCalendarAdapter();
  }
  return new DemoCalendarAdapter();
}
