// ============================================================================
// COPY WHAT'S SHOWN — the events on screen, as a table you can paste anywhere.
// ============================================================================
// "What's shown" = the same events the calendar is drawing right now: the
// gyms picked in the logo row, the category / chip, the search box, and the
// days in view (Full Month, Days 1-15, a single week, Today → End of Month).
// In Table View it is every row in the table.
//
// The clipboard gets two versions at once: a real table (pastes as a table in
// Gmail, Outlook, Word, Google Docs) and tab-separated text (pastes into
// cells in Excel / Google Sheets). Nothing is invented: a value iClass didn't
// send stays blank. Columns + spots: src/lib/eventRow.js (shared with the Export window).
//
// COPY ALL DATA (Jayme 2026-12-01: "if i pick a gym to look at or a few i should be able to copy ... all
// the data for the events"): the same events on screen, but every section the Export window has for events -
// every event column, Camp days, Price tables, Audit findings, Dismissed warnings, and when each gym's iClass
// setup was last read (so a blank says "not read", never "fine"). Built by the Export window's own section
// builders (src/lib/exportData.js), so this copy and the Export window can never say different things.
// ============================================================================
import { multiDayEventTypes, getErrorLabel } from './constants';
import { eventFallsOnDate } from './utils';
import { buildEventRows, toClipboard, fetchDayCounts, DEFAULT_COPY_COLUMNS, EVENT_COLUMNS } from '../../lib/eventRow';
import { buildSections, fetchExportExtras, fetchSetupReads, toClipboardAll } from '../../lib/exportData';
import { isErrorAcknowledgedAnywhere } from '../../lib/validationHelpers';

// The events the calendar is drawing for the days in view.
export const eventsInView = (events, displayDates, currentYear, currentMonth) =>
  events.filter(e => displayDates.some(d =>
    eventFallsOnDate(e, d, currentYear, currentMonth, multiDayEventTypes)));

// The columns, the spots number and the formatting come from the ONE shared list (src/lib/eventRow.js), so
// this copy, the Export window's Copy and its CSV file always agree. Spots = the fullest day, like the calendar.
export const buildCopy = async (events, gymsList = [], columnKeys = DEFAULT_COPY_COLUMNS) => {
  const dayCounts = await fetchDayCounts(events);
  return toClipboard(buildEventRows(events, { columnKeys, gymsList, dayCounts }));
};

// The Export window's sections that are about the events themselves. Left out on purpose: Monthly
// requirements (per gym per month, not per event) and the Sync log (admin only).
export const ALL_DATA_SECTIONS = ['events', 'camp_days', 'price_tables', 'audit', 'dismissed', 'setup_reads'];

export const buildCopyAll = async (events, gymsList = []) => {
  const gymIds = [...new Set(events.map((e) => e.gym_id).filter(Boolean))].sort();
  const [{ dayCounts, extras }, setupReads] = await Promise.all([fetchExportExtras(events), fetchSetupReads(gymIds)]);
  const ctx = {
    events,
    columnKeys: EVENT_COLUMNS.map((c) => c.key),
    gyms: gymsList,
    gymIds,
    gymName: (id) => gymsList.find((g) => g.id === id)?.name || '',
    dayCounts,
    extras,
    isDismissed: (e, msg) => isErrorAcknowledgedAnywhere(e, msg, []),   // same as the Export window
    errorLabel: (t) => getErrorLabel(t) || t,
    setupReads,
  };
  return { ...toClipboardAll(buildSections(ALL_DATA_SECTIONS, ctx)), count: events.length };
};

// Puts both versions on the clipboard. Takes the copy itself OR a promise of it: the clipboard is claimed
// on the click and filled when the data arrives (browsers refuse a write that starts too long after the
// click, and reading every section can take a few seconds). Falls back to plain text if the browser won't
// take the table version. Returns the copy.
export const copyToClipboardRich = async (payloadOrPromise) => {
  const job = Promise.resolve(payloadOrPromise);
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) {
      await navigator.clipboard.write([new window.ClipboardItem({
        'text/plain': job.then(({ text }) => new Blob([text], { type: 'text/plain' })),
        'text/html': job.then(({ html }) => new Blob([html], { type: 'text/html' })),
      })]);
      return job;
    }
  } catch (e) { /* fall through to plain text */ }
  const { text } = await job;   // a failed read throws here, so the caller says "Could not copy"
  await navigator.clipboard.writeText(text);
  return job;
};
