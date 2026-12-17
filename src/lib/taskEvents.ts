'use client';

/**
 * Daily task verification events for «قطة سفرة».
 *
 * A task reward can only be claimed after the real action happened today.
 * The action itself records an event here at the moment it succeeds
 * (like/comment/share/browse/publish/guess), and the game reads today's
 * events before enabling «استلم». For signed-in players the game also
 * cross-checks the server (likes/comments/experiences/stories/game_plays
 * created today) via GET /api/game/tasks, so actions done on another
 * device count too. Events are stored per local day and reset daily.
 */

export type TaskEventId =
  | 'checkin' | 'browse' | 'like' | 'comment' | 'share' | 'guess' | 'publish';

const KEY = 'sfraa-task-events-v1';

export function taskDayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

interface StoredEvents {
  day: string;
  events: TaskEventId[];
}

function readStored(): StoredEvents {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredEvents;
      if (parsed.day === taskDayKey() && Array.isArray(parsed.events)) return parsed;
    }
  } catch {
    /* corrupted storage — start fresh for today */
  }
  return { day: taskDayKey(), events: [] };
}

/** Record that a real task action just succeeded today. */
export function recordTaskEvent(id: TaskEventId): void {
  try {
    const stored = readStored();
    if (!stored.events.includes(id)) {
      stored.events.push(id);
      localStorage.setItem(KEY, JSON.stringify(stored));
    }
  } catch {
    /* storage unavailable — server check still covers signed-in actions */
  }
}

/** Task ids verified locally for today. */
export function todaysTaskEvents(): TaskEventId[] {
  return readStored().events;
}
