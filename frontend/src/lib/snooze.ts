const DAY = 24 * 3600 * 1000;
const PREFIX = 'lescracks.snooze.';

/** How long a closed announcement stays away unless it says otherwise. */
export const SNOOZE_DAYS = 3;

/** One entry per member, so two accounts on the same computer do not hide things from each other. */
export const snoozeKey = (memberId: number | string | undefined, name: string) => `${PREFIX}${memberId ?? 'visitor'}.${name}`;

export const snoozeUntil = (now: number, days: number) => String(now + days * DAY);

/** An unreadable or missing date shows the announcement: hiding by mistake would be worse. */
export const isSnoozed = (stored: string | null, now: number) => Number(stored ?? 0) > now;
