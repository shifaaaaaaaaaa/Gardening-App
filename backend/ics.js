// ============================================================
// .ics calendar export (session 6.5)
// ------------------------------------------------------------
// Turns a list of garden tasks into an iCalendar (.ics) file that
// any calendar app — Apple Calendar, Google Calendar — can import.
// ============================================================

function pad(n) {
  return String(n).padStart(2, '0');
}

// A plain calendar date: YYYYMMDD (used for all-day events).
function icsDate(d) {
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
}

// A UTC timestamp: YYYYMMDDTHHMMSSZ.
function icsStamp(d) {
  return (
    `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  );
}

// Calendar text escapes commas, semicolons, and backslashes.
function escapeICS(text) {
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
}

// Turn an "HH:MM" time-of-day into an iCalendar alarm trigger — a
// duration measured from the start of the (all-day) event at midnight.
function timeToTrigger(hhmm) {
  const [h, m] = String(hhmm || '09:00').split(':').map(Number);
  let trigger = 'PT';
  if (h) trigger += `${h}H`;
  if (m) trigger += `${m}M`;
  return trigger === 'PT' ? 'PT0H' : trigger;
}

// Build the whole .ics file from a list of tasks.
// Each task becomes an all-day event with a reminder alarm. The
// reminder time is the gardener's choice — `options.weekdayTime` and
// `options.weekendTime` as "HH:MM" — defaulting to 5pm and 9am.
function buildICS(tasks, options = {}) {
  const weekdayTrigger = timeToTrigger(options.weekdayTime || '17:00');
  const weekendTrigger = timeToTrigger(options.weekendTime || '09:00');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Garden Planner//Tasks//EN',
    'CALSCALE:GREGORIAN',
  ];
  const stamp = icsStamp(new Date());

  tasks.forEach((task) => {
    const due = new Date(task.dueDate);
    const isWeekend = due.getDay() === 0 || due.getDay() === 6;
    const trigger = isWeekend ? weekendTrigger : weekdayTrigger;

    lines.push(
      'BEGIN:VEVENT',
      `UID:${task.id}@gardenplanner`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(due)}`,
      `SUMMARY:${escapeICS(task.label)}`,
      `STATUS:${task.done ? 'COMPLETED' : 'CONFIRMED'}`,
      'BEGIN:VALARM',
      `TRIGGER:${trigger}`,
      'ACTION:DISPLAY',
      'DESCRIPTION:Garden task reminder',
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  // iCalendar requires CRLF line endings.
  return lines.join('\r\n');
}

module.exports = { buildICS };
