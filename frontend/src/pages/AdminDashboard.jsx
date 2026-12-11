import { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  PlusCircle,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { eventsApi } from '../api/client';
import { formatCurrency, formatDateTime, isEventPast } from '../utils/formatters';
import AdminEventModal from '../components/AdminEventModal';
import AddSeatsModal from '../components/AddSeatsModal';

export default function AdminDashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [seatsEvent, setSeatsEvent] = useState(null);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  const loadAllEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await eventsApi.search({});
      setEvents(data.events || []);
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllEvents();
  }, [loadAllEvents]);

  const handleSaved = (savedEvent, wasEditing) => {
    setShowCreateModal(false);
    setEditingEvent(null);
    setEvents((prev) => {
      if (wasEditing) {
        return prev.map((ev) => (ev.id === savedEvent.id ? savedEvent : ev));
      }
      return [...prev, savedEvent].sort(
        (a, b) => new Date(a.dateTime) - new Date(b.dateTime)
      );
    });
    showToast(
      'success',
      wasEditing ? `Updated "${savedEvent.name}"` : `Created "${savedEvent.name}"`
    );
  };

  const handleSeatsAdded = (updatedEvent) => {
    setSeatsEvent(null);
    setEvents((prev) =>
      prev.map((ev) => (ev.id === updatedEvent.id ? updatedEvent : ev))
    );
    showToast('success', `Added seats to "${updatedEvent.name}"`);
  };

  const handleDelete = async (event) => {
    if (!window.confirm(`Delete "${event.name}" (${event.eventCode})?`)) return;
    try {
      await eventsApi.remove(event.id);
      setEvents((prev) => prev.filter((item) => item.id !== event.id));
      showToast('success', `Deleted "${event.name}"`);
    } catch (err) {
      showToast('error', err.message);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Control Center
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white">
            Manage Events & Seat Inventory
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Add New Event
        </button>
      </div>

      {feedback && (
        <div
          className={`mb-6 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-xs uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Event</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No events created yet. Click &quot;Add New Event&quot; to get started.
                  </td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-800/30">
                    <td className="px-5 py-4 font-mono text-xs text-slate-300">
                      {event.eventCode}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-white">{event.name}</p>
                      <p className="text-xs text-slate-400">{event.venue}</p>
                    </td>
                    <td className="px-5 py-4 capitalize text-slate-300">{event.category}</td>
                    <td className="px-5 py-4 text-slate-300">
                      <span>{formatDateTime(event.dateTime)}</span>
                      {isEventPast(event.dateTime) && (
                        <span className="ml-2 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-400">
                          Past
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-semibold text-white">
                      {formatCurrency(event.ticketPrice)}
                    </td>
                    <td className="px-5 py-4 font-semibold text-emerald-400">
                      {event.seatsAvailable}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSeatsEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          Seats
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {(showCreateModal || editingEvent) && (
        <AdminEventModal
          event={editingEvent}
          onClose={() => {
            setShowCreateModal(false);
            setEditingEvent(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {seatsEvent && (
        <AddSeatsModal
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onSuccess={handleSeatsAdded}
        />
      )}
    </main>
  );
}
