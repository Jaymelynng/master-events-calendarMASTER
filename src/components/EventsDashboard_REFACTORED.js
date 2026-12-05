// ============================================================================
// EVENTS DASHBOARD - Main component that assembles all dashboard pieces
// ============================================================================
// This file was refactored from 4,148 lines to ~350 lines!
// All logic is now in useEventsDashboard.js
// All UI components are in their own files in the EventsDashboard folder
// ============================================================================

import React, { Suspense, lazy, useState } from 'react';
import { CheckCircle, ChevronUp, Loader } from 'lucide-react';

// Custom hook with all state and logic
import useEventsDashboard from './EventsDashboard/useEventsDashboard';

// Constants and utilities
import { theme } from './EventsDashboard/constants';
import { rulesApi } from '../lib/api';

// Components
import DashboardHeader, { ActionButtons } from './EventsDashboard/DashboardHeader';
import BulkPortalOpener from './EventsDashboard/BulkPortalOpener';
import MonthlyRequirementsTable from './EventsDashboard/MonthlyRequirementsTable';
import CalendarControls, { CalendarLegend } from './EventsDashboard/CalendarControls';
import CalendarGrid from './EventsDashboard/CalendarGrid';
import TableView from './EventsDashboard/TableView';
import EventDetailPanel from './EventsDashboard/EventDetailPanel';
import { eventsInView, buildCopy, buildCopyAll, copyToClipboardRich } from './EventsDashboard/copyVisible';
import { useNotOnPortalCamps } from '../lib/iclassCamp';
import { DEFAULT_COPY_COLUMNS } from '../lib/eventRow';

// Lazy-loaded modals (only load when needed)
const AddEventModal = lazy(() => import('./EventsDashboard/AddEventModal'));
const BulkImportModal = lazy(() => import('./EventsDashboard/BulkImportModal'));
const SyncModal = lazy(() => import('./EventsDashboard/SyncModal'));
const ExportModal = lazy(() => import('./EventsDashboard/ExportModal'));
const DismissRuleModal = lazy(() => import('./EventsDashboard/DismissRuleModal'));
const AdminDashboard = lazy(() => import('./AdminDashboard/AdminDashboard'));

// Loading fallback for lazy components
const ModalLoader = () => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
    <div className="bg-white rounded-lg p-6">
      <Loader className="w-8 h-8 animate-spin text-gray-500" />
    </div>
  </div>
);

// ============================================================================
// MAIN COMPONENT
// ============================================================================

const EventsDashboard = () => {
  // Get all state and functions from our custom hook
  const dashboard = useEventsDashboard();

  // Destructure for cleaner JSX
  const {
    // Data
    events, gymsList, eventTypes, setEventTypes, monthlyRequirements, setMonthlyRequirements, gymLinks, gymRules,
    // Loading
    loading,
    // View state
    currentMonth, currentYear, calendarView, viewMode, displayDates,
    setCalendarView, setViewMode, errorFocus, setErrorFocus,
    // Filters
    selectedGym, setSelectedGym, selectedGyms, setSelectedGyms, visibleGyms, selectedEventType, setSelectedEventType,
    searchTerm, setSearchTerm,
    // Computed
    allGyms, allGymsFromList, uniqueGymsWithEvents, eventTypesFromEvents, filteredEvents,
    // Modals
    showAddEventModal, setShowAddEventModal,
    showBulkImportModal, setShowBulkImportModal,
    showSyncModal, setShowSyncModal,
    showExportModal, setShowExportModal,
    showAdminPortal, setShowAdminPortal,
    showAuditHistory, setShowAuditHistory,
    dismissModalState, setDismissModalState,
    // Event editing
    editingEvent, setEditingEvent, newEvent, setNewEvent,
    // Bulk import
    rawEventListings, setRawEventListings, selectedGymId, setSelectedGymId,
    validationResults, setValidationResults, importTiming, setImportTiming,
    bulkImportData, setBulkImportData,
    // Panel
    selectedEventForPanel, setSelectedEventForPanel, copiedUrl, setCopiedUrl,
    // Audit
    auditHistory, loadingAudit, loadAuditHistory,
    // UI feedback
    copySuccess, showBackToTop, showToast, toastMessage,
    // Refs
    topRef, calendarRef, gymRefs,
    // Functions
    getEventCounts, getMissingEventTypes, getGymLinkUrl, isMatchedByRule,
    goToPreviousMonth, goToNextMonth, handleCalendarViewChange, scrollToGym, scrollToTop,
    getAllUrlsForEventType, openMultipleTabs, handleMagicControlClick,
    handleAddEvent, handleEditEvent, handleDeleteEvent,
    acknowledgeValidationError, resetAcknowledgedErrors,
  } = dashboard;

  // Camps built in iClass but hidden from the portal - drawn faded on the CALENDAR ONLY (never in
  // counts, the table, exports, emails or "Copy what's shown"). Same gym / type / search filters.
  const notOnPortal = useNotOnPortalCamps(currentYear, currentMonth, gymsList, events)
    .filter(e => (selectedGyms.length === 0 || selectedGyms.includes(e.gym_name))
      && (selectedEventType === 'all' || e.type === selectedEventType)
      && (!searchTerm || (e.title || '').toLowerCase().includes(searchTerm.toLowerCase())));

  // Portal filter (Jayme 2026-11-10): Both (default) = live events + the faded not-on-portal camps;
  // On portal = only what parents can see and book; Not on portal = only the faded camps.
  const [portalView, setPortalView] = useState('both');
  const portalEvents = portalView === 'on' ? filteredEvents
    : portalView === 'off' ? notOnPortal
    : (notOnPortal.length ? [...filteredEvents, ...notOnPortal] : filteredEvents);
  const inView = (list) => (viewMode === 'table' ? list : eventsInView(list, displayDates, currentYear, currentMonth));

  // The events actually on screen: in Table View every row; on the calendar only those that fall on the
  // days in view. Feeds "Copy what's shown" - so the copy follows the Portal filter too.
  const shownEvents = inView(portalEvents);
  const portalCounts = { on: inView(filteredEvents).length, off: inView(notOnPortal).length };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: theme.colors.background }}>
        <div className="text-center">
          <Loader className="w-12 h-12 animate-spin text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Loading events...</p>
        </div>
      </div>
    );
  }

  // Full-page Admin Dashboard - replaces calendar view when active
  if (showAdminPortal) {
    return (
      <Suspense fallback={<ModalLoader />}>
        <AdminDashboard
          gyms={gymsList}
          events={events}
          eventTypes={eventTypes}
          onEventTypesChange={setEventTypes}
          monthlyRequirements={monthlyRequirements}
          onMonthlyRequirementsChange={setMonthlyRequirements}
          currentMonth={currentMonth}
          currentYear={currentYear}
          onClose={() => setShowAdminPortal(false)}
          onOpenSyncModal={() => {
            setShowAdminPortal(false);
            setTimeout(() => setShowSyncModal(true), 100);
          }}
          onOpenBulkImport={() => {
            setShowAdminPortal(false);
            setTimeout(() => setShowBulkImportModal(true), 100);
          }}
          onOpenAuditHistory={() => {
            setShowAdminPortal(false);
            setTimeout(() => {
              loadAuditHistory();
              setShowAuditHistory(true);
            }, 100);
          }}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen pb-16" style={{ backgroundColor: theme.colors.background }}>

      {/* Copy Success Notification */}
      {copySuccess && (
        <div className="fixed top-4 right-4 z-50 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          {copySuccess}
        </div>
      )}

      {/* ==================== MODALS ==================== */}

      {showAddEventModal && (
        <Suspense fallback={<ModalLoader />}>
          <AddEventModal
            theme={theme}
            gymsList={gymsList}
            newEvent={newEvent}
            setNewEvent={setNewEvent}
            editingEvent={editingEvent}
            setEditingEvent={setEditingEvent}
            onClose={() => setShowAddEventModal(false)}
            onAdd={handleAddEvent}
            onDelete={handleDeleteEvent}
          />
        </Suspense>
      )}

      {showBulkImportModal && (
        <Suspense fallback={<ModalLoader />}>
          <BulkImportModal
            theme={theme}
            gymsList={gymsList}
            rawEventListings={rawEventListings}
            setRawEventListings={setRawEventListings}
            selectedGymId={selectedGymId}
            setSelectedGymId={setSelectedGymId}
            validationResults={validationResults}
            importTiming={importTiming}
            bulkImportData={bulkImportData}
            setBulkImportData={setBulkImportData}
            onClose={() => setShowBulkImportModal(false)}
            onReset={() => {
              setBulkImportData('');
              setRawEventListings('');
              setSelectedGymId('');
              setValidationResults(null);
              setImportTiming({ convertMs: null, importMs: null, totalMs: null });
            }}
          />
        </Suspense>
      )}

      {showSyncModal && (
        <Suspense fallback={<ModalLoader />}>
          <SyncModal
            theme={theme}
            onClose={() => setShowSyncModal(false)}
            onBack={() => {
              setShowSyncModal(false);
              setTimeout(() => setShowAdminPortal(true), 100);
            }}
            gyms={gymsList}
          />
        </Suspense>
      )}

      {showExportModal && (
        <Suspense fallback={<ModalLoader />}>
          <ExportModal
            onClose={() => setShowExportModal(false)}
            events={events}
            gyms={gymsList}
            monthlyRequirements={monthlyRequirements}
            currentMonth={currentMonth}
            currentYear={currentYear}
          />
        </Suspense>
      )}

      {dismissModalState && (
        <Suspense fallback={<ModalLoader />}>
          <DismissRuleModal
            errorMessage={dismissModalState.errorMessage}
            gymId={dismissModalState.gymId}
            eventType={dismissModalState.eventType}
            ruleEligible={dismissModalState.ruleEligible}
            ruleInfo={dismissModalState.ruleInfo}
            onCancel={() => setDismissModalState(null)}
            onDismiss={async (note) => {
              await acknowledgeValidationError(dismissModalState.eventId, dismissModalState.errorMessage, note);
              setDismissModalState(null);
            }}
            onDismissAndRule={async (note, label, eventType, duration = {}) => {
              await acknowledgeValidationError(dismissModalState.eventId, dismissModalState.errorMessage, note, true);
              // Actually create the rule (this was previously a stub) so a rule
              // made off a calendar error is real — with Permanent/Temporary dates.
              const ri = dismissModalState.ruleInfo;
              if (ri && dismissModalState.gymId) {
                const temporary = duration.isPermanent === false;
                const isProgramSynonym = ri.ruleType === 'program_synonym';
                const ruleTypeMap = { time: 'valid_time', program_synonym: 'program_synonym' };
                try {
                  await rulesApi.create({
                    is_permanent: !temporary,
                    start_date: temporary ? duration.startDate : null,
                    end_date: temporary ? duration.endDate : null,
                    gym_ids: [dismissModalState.gymId],
                    program: isProgramSynonym ? label.toUpperCase() : (eventType || dismissModalState.eventType || 'CAMP'),
                    scope: 'all_events',
                    rule_type: ruleTypeMap[ri.ruleType] || ri.ruleType,
                    value: isProgramSynonym ? String(ri.value).toLowerCase() : ri.value,
                    label,
                    created_by: 'calendar_panel',
                  });
                } catch (err) {
                  alert(`Accepted, but the rule couldn't be saved: ${err.message}. Add it in Gym Rules.`);
                }
              }
              setDismissModalState(null);
            }}
          />
        </Suspense>
      )}

      {/* Audit History Modal */}
      {showAuditHistory && (
        <AuditHistoryModal
          auditHistory={auditHistory}
          loadingAudit={loadingAudit}
          onClose={() => setShowAuditHistory(false)}
        />
      )}

      {/* ==================== MAIN CONTENT ==================== */}

      <div ref={topRef} className="relative z-10 w-full">
        <div className="w-full">

          {/* Dashboard Header */}
          <DashboardHeader
            currentMonth={currentMonth}
            currentYear={currentYear}
            onPreviousMonth={goToPreviousMonth}
            onNextMonth={goToNextMonth}
            events={events}
            uniqueGymsWithEvents={uniqueGymsWithEvents}
            allGyms={allGyms}
            getMissingEventTypes={getMissingEventTypes}
            setViewMode={setViewMode}
            setSelectedGym={setSelectedGym}
            setSelectedEventType={setSelectedEventType}
            setCalendarView={setCalendarView}
            loadAuditHistory={loadAuditHistory}
            setShowAuditHistory={setShowAuditHistory}
          />

          {/* Action Buttons (Sync & Export) */}
          <ActionButtons
            onOpenAdminPortal={() => setShowAdminPortal(true)}
            onOpenExportModal={() => setShowExportModal(true)}
          />

          {/* Bulk Portal Opener + Monthly Requirements goals (side-by-side row to save vertical space) */}
          {/* Side by side: the opener and the monthly goals stack in a narrow
              left column, the gym table takes the rest of the width. They were
              three full-width blocks running down the page; this is one row. */}
          <div className="grid gap-3 mx-2 mb-3 lg:grid-cols-[320px_1fr] items-start">
            <div className="flex flex-col gap-3">
            <BulkPortalOpener
              getAllUrlsForEventType={getAllUrlsForEventType}
              openMultipleTabs={openMultipleTabs}
              gymLinks={gymLinks}
              events={events}
              eventTypes={eventTypes}
            />

            {/* Monthly Requirements goals — dynamic, driven by `monthly_requirements` table.
                Add/edit/remove a row in admin and this card auto-adjusts (column count
                follows the number of requirements). Color is assigned by a per-type lookup
                with a neutral fallback for new types we haven't seen before. */}
            <div
              className="rounded-xl border p-3 flex flex-col justify-center items-center text-center"
              style={{
                background: '#f7f3f3',
                borderColor: '#c5b4b4',
                boxShadow: '0 8px 18px rgba(90,70,70,.18), inset 0 1px 0 rgba(255,255,255,.8)',
              }}
            >
              <div className="mb-2 text-sm font-black uppercase tracking-wide" style={{ color: '#6e5658' }}>
                Monthly Requirements
              </div>

              {(() => {
                // Labels for human-readable display only. Colors come from
                // event_types.color in Supabase — single source of truth.
                // Change a color in Admin → it propagates here too.
                const REQ_LABELS = {
                  'CLINIC': 'Clinics',
                  'KIDS NIGHT OUT': 'KNOs',
                  'OPEN GYM': 'Open Gym',
                  'CAMP': 'Camps',
                  'SPECIAL EVENT': 'Special',
                };

                // Build hex lookup from live eventTypes (DB-driven)
                const colorByType = {};
                (eventTypes || []).forEach(et => {
                  const key = (et.name || et.event_type || '').toUpperCase();
                  if (key && et.color) colorByType[key] = et.color;
                });

                // Convert hex → soft-tint background + medium border
                const hexToRgba = (hex, alpha) => {
                  if (!hex) return `rgba(180,143,143,${alpha})`;
                  const v = hex.replace('#', '');
                  const full = v.length === 3 ? v.split('').map(c => c + c).join('') : v;
                  const n = parseInt(full, 16);
                  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
                };
                const FALLBACK_HEX = '#b48f8f';

                const entries = Object.entries(monthlyRequirements || {}).filter(([, v]) => v != null);
                if (entries.length === 0) {
                  return (
                    <div className="text-xs italic" style={{ color: '#9a8b8b' }}>
                      No monthly requirements configured. Add some in admin.
                    </div>
                  );
                }
                const cols = Math.min(entries.length, 4);

                return (
                  <div
                    className="w-full grid gap-2"
                    style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
                  >
                    {entries.map(([type, count]) => {
                      const hex = colorByType[type.toUpperCase()] || FALLBACK_HEX;
                      const label = REQ_LABELS[type] || type;
                      return (
                        <div
                          key={type}
                          className="rounded-lg border px-2 py-3 text-center"
                          style={{
                            background: hexToRgba(hex, 0.18),
                            borderColor: hexToRgba(hex, 0.55),
                            boxShadow: '0 2px 6px rgba(70,60,75,.14), inset 0 1px 0 rgba(255,255,255,.55)',
                          }}
                        >
                          <div className="text-[11px] font-black uppercase" style={{ color: '#6e5658' }}>{label}</div>
                          <div className="text-2xl font-black" style={{ color: '#263044' }}>{count}</div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <div
                className="mt-2 w-full rounded-lg border px-3 py-2 text-center text-xs font-black"
                style={{ background: 'rgba(255,255,255,.75)', borderColor: '#ded1d1', color: '#71585a', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.85)' }}
              >
                Required per gym each month
              </div>
            </div>
            </div>

            <div>
          <MonthlyRequirementsTable
            gymRules={gymRules}
            gymsList={gymsList}
            currentMonth={currentMonth}
            currentYear={currentYear}
            onPreviousMonth={goToPreviousMonth}
            onNextMonth={goToNextMonth}
            allGyms={allGyms}
            events={events}
            eventTypes={eventTypes}
            monthlyRequirements={monthlyRequirements}
            gymLinks={gymLinks}
            scrollToGym={scrollToGym}
            getGymLinkUrl={getGymLinkUrl}
            handleMagicControlClick={handleMagicControlClick}
            getEventCounts={getEventCounts}
          />
            </div>
          </div>

          {/* Calendar Controls */}
          <CalendarControls
            currentMonth={currentMonth}
            currentYear={currentYear}
            onPreviousMonth={goToPreviousMonth}
            onNextMonth={goToNextMonth}
            calendarView={calendarView}
            onCalendarViewChange={handleCalendarViewChange}
            viewMode={viewMode}
            onViewModeToggle={() => setViewMode(viewMode === 'calendar' ? 'table' : 'calendar')}
            selectedGyms={selectedGyms}
            onGymsChange={setSelectedGyms}
            selectedEventType={selectedEventType}
            onEventTypeChange={setSelectedEventType}
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            gymsList={gymsList}
            eventTypesFromEvents={eventTypesFromEvents}
            eventTypes={eventTypes}
            onAddEvent={() => setShowAddEventModal(true)}
            portalView={portalView}
            onPortalViewChange={setPortalView}
            portalCounts={portalCounts}
            errorFocus={errorFocus}
            onErrorFocusToggle={() => setErrorFocus(f => !f)}
            shownCount={shownEvents.length}
            onCopyShown={async () => {
              try {
                // a copy that holds not-live camps gets the "Live on Portal" column so each row says which it is
                const cols = shownEvents.some(e => e.not_on_portal) ? [...DEFAULT_COPY_COLUMNS, 'live'] : undefined;
                const payload = await copyToClipboardRich(buildCopy(shownEvents, gymsList, cols));
                return payload.count;
              } catch (err) {
                alert(`Could not copy: ${err.message}`);
                return null;
              }
            }}
            onCopyAll={async () => {
              try {
                // every section the Export window has for these same events (src/lib/exportData.js)
                const payload = await copyToClipboardRich(buildCopyAll(shownEvents, gymsList));
                return payload.count;
              } catch (err) {
                alert(`Could not copy: ${err.message}`);
                return null;
              }
            }}
          />

          {/* Table View */}
          {viewMode === 'table' && (
            <TableView filteredEvents={portalEvents} eventTypes={eventTypes} />
          )}

          {/* Calendar View */}
          {viewMode === 'calendar' && (
            <div className="space-y-2">
              {/* Days, weeks, Error view and the Portal filter now live in the one control panel
                  (CalendarControls) - Jayme 2026-11-10. */}
              {/* Calendar Legend — only in Errors Focus mode. Normal view is
                  events + spots; the error-dot legend only matters when you're
                  hunting errors. */}
              {errorFocus && <CalendarLegend theme={theme} />}

              {/* Calendar Grid */}
              <CalendarGrid
                displayDates={displayDates}
                allGymsFromList={visibleGyms}
                gymsList={gymsList}
                filteredEvents={portalEvents}
                eventTypes={eventTypes}
                currentMonth={currentMonth}
                currentYear={currentYear}
                calendarRef={calendarRef}
                gymRefs={gymRefs}
                selectedEventForPanel={selectedEventForPanel}
                onEventSelect={setSelectedEventForPanel}
                errorFocus={errorFocus}
              />

              {/* Bottom Navigation & Add Event */}
              <BottomNavigation
                currentMonth={currentMonth}
                currentYear={currentYear}
                onPreviousMonth={goToPreviousMonth}
                onNextMonth={goToNextMonth}
                onAddEvent={() => setShowAddEventModal(true)}
              />

              {/* Event Detail Panel */}
              {selectedEventForPanel && (
                <EventDetailPanel
                  event={selectedEventForPanel}
                  gymsList={gymsList}
                  gymLinks={gymLinks}
                  copiedUrl={copiedUrl}
                  onClose={() => setSelectedEventForPanel(null)}
                  onCopyUrl={setCopiedUrl}
                  onEditEvent={handleEditEvent}
                  onDismissError={setDismissModalState}
                  onResetAcknowledgedErrors={resetAcknowledgedErrors}
                  isMatchedByRule={isMatchedByRule}
                  eventTypes={eventTypes}
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Back to Top Button */}
      {showBackToTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 w-12 h-12 rounded-full shadow-lg hover:scale-105 transition-transform duration-200 z-40"
          style={{ backgroundColor: theme.colors.primary }}
        >
          <ChevronUp className="w-6 h-6 text-white mx-auto" />
        </button>
      )}

      {/* Toast Notification */}
      {showToast && (
        <div
          className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 px-6 py-3 rounded-lg shadow-xl backdrop-blur-sm"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            border: `2px solid ${theme.colors.primary}`,
          }}
        >
          <div className="flex items-center gap-2 text-sm font-medium" style={{ color: theme.colors.textPrimary }}>
            {toastMessage}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

// Bottom navigation component
function BottomNavigation({ currentMonth, currentYear, onPreviousMonth, onNextMonth, onAddEvent }) {
  return (
    <>
      {/* Same look as the month bar above the calendar: month = plain bold text, Previous / Next = raised white buttons */}
      <div className="flex justify-center items-center gap-4 mb-4 mt-6">
        <button
          onClick={onPreviousMonth}
          className="flex items-center gap-1 px-4 py-1.5 rounded-full text-sm font-bold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
          style={{ background: '#ffffff', color: '#2b2224', border: '1.5px solid #d9c4c4', boxShadow: '0 3px 8px rgba(60,30,30,.22)' }}
        >
          ‹ Previous
        </button>
        <div className="font-black text-center" style={{ color: '#2b2224', fontSize: 20, minWidth: 180 }}>
          {new Date(currentYear, currentMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </div>
        <button
          onClick={onNextMonth}
          className="flex items-center gap-1 px-4 py-1.5 rounded-full text-sm font-bold cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
          style={{ background: '#ffffff', color: '#2b2224', border: '1.5px solid #d9c4c4', boxShadow: '0 3px 8px rgba(60,30,30,.22)' }}
        >
          Next ›
        </button>
      </div>

      {/* (ADD EVENT button removed 2026-11-04 - every event comes from the iClass sync) */}
    </>
  );
}

// Audit History Modal component
function AuditHistoryModal({ auditHistory, loadingAudit, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">🔍 Event Change History</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl">✕</button>
        </div>

        {loadingAudit ? (
          <div className="flex items-center justify-center py-12">
            <Loader className="w-8 h-8 animate-spin text-gray-500" />
          </div>
        ) : auditHistory.length === 0 ? (
          <div className="text-center py-12 text-gray-500">No change history found</div>
        ) : (
          <div className="overflow-y-auto flex-1">
            {auditHistory.map((audit, idx) => (
              <div key={idx} className="mb-6 pb-6 border-b last:border-b-0">
                <div className="flex justify-between items-start mb-2">
                  <div className="text-sm text-gray-500">
                    {new Date(audit.changed_at).toLocaleString()}
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    audit.action === 'CREATE' ? 'bg-green-100 text-green-800' :
                    audit.action === 'UPDATE' ? 'bg-blue-100 text-blue-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {audit.action}
                  </span>
                </div>
                <div className="font-medium text-gray-800 mb-1">{audit.event_title || 'Unknown Event'}</div>
                <div className="text-sm text-gray-600">{audit.gym_id} • {audit.event_date}</div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default EventsDashboard;
