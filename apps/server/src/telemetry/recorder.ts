import { db } from '../db';
import { telemetryEvents } from '../db/schema';

export const recorder = {
  track: (
    eventName: string,
    userId?: string | null,
    properties?: Record<string, unknown>,
    durationMs?: number,
    sessionId?: string,
  ): void => {
    setImmediate(async () => {
      try {
        await db.insert(telemetryEvents).values({
          eventName,
          userId: userId ?? undefined,
          sessionId,
          properties: properties ? JSON.stringify(properties) : undefined,
          durationMs,
        });
      } catch { /* telemetry must never crash the app */ }
    });
  },
};
