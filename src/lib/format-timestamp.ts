function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

export function formatDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatTimeInput(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Parses "YYYY-MM-DD" + "HH:MM" as local time. The time is optional - a blank
 * time (which happens whenever the time-of-day category is cleared or changed
 * to something that conflicts with the typed time - see handleTimeOfDayChange)
 * isn't an error, it just means "no exact time was given," and falls back to
 * midnight as a neutral placeholder rather than guessing. Returns null only
 * when the date is malformed, or the time is non-blank but doesn't parse.
 */
export function parseDateTimeInputs(dateInput: string, timeInput: string): Date | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput.trim());
  if (!dateMatch) return null;

  const trimmedTime = timeInput.trim();
  let hours = 0;
  let minutes = 0;

  if (trimmedTime !== '') {
    const timeMatch = /^(\d{2}):(\d{2})$/.exec(trimmedTime);
    if (!timeMatch) return null;
    hours = Number(timeMatch[1]);
    minutes = Number(timeMatch[2]);
  }

  const [, year, month, day] = dateMatch;
  const date = new Date(Number(year), Number(month) - 1, Number(day), hours, minutes);

  return Number.isNaN(date.getTime()) ? null : date;
}
