import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Plus, CheckCircle2, AlertCircle } from 'lucide-react';
import { eventsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SearchFilters from '../components/SearchFilters';
import EventCard from '../components/EventCard';
import BookTicketsModal from '../components/BookTicketsModal';
import AdminEventModal from '../components/AdminEventModal';
import AddSeatsModal from '../components/AddSeatsModal';

export default function EventsDashboard() {
  const { isAdmin } = useAuth();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFiltered, setIsFiltered] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [bookingEvent, setBookingEvent] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [seatsEvent, setSeatsEvent] = useState(null);

  const showToast = (type, message) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  const fetchUpcoming = useCallback(async () => {
    setLoading(true);
    try {
      const data = await eventsApi.listUpcoming();
      setEvents(data.events || []);
      setIsFiltered(false);
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUpcoming();
  }, [fetchUpcoming]);

  const handleSearch = async (filters) => {
    setLoading(true);
    try {
      const data = await eventsApi.search(filters);
      setEvents(data.events || []);
      setIsFiltered(true);
    } catch (err) {
      showToast('error', err.message);
    } finally {
      setLoading(false);
    }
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

  const handleBookingSuccess = (booking) => {
    setBookingEvent(null);
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === booking.eventId
          ? { ...ev, seatsAvailable: Math.max(0, ev.seatsAvailable - booking.tickets) }
          : ev
      )
    );
    showToast(
      'success',
      `Booked ${booking.tickets} ticket(s) for "${booking.event?.name || 'event'}"!`
    );
  };

  const handleEventSaved = (savedEvent, wasEditing) => {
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
    showToast(
      'success',
      `Seats updated for "${updatedEvent.name}" (${updatedEvent.seatsAvailable} available)`
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 rounded-3xl border border-slate-800/90 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/50 p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
            <CalendarDays className="h-3.5 w-3.5" />
            {isFiltered ? 'Filtered Results' : 'Live Upcoming Events'}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Discover & Book Unforgettable Events
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Browse concerts, conferences, sports fixtures, and theatre performances. Reserve
            your seats instantly with live availability.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        )}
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

      <SearchFilters onSearch={handleSearch} onReset={fetchUpcoming} loading={loading} />

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">
            {isFiltered ? 'Search Results' : 'Upcoming Events'}
            <span className="ml-2 text-sm font-normal text-slate-400">
              ({events.length})
            </span>
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50"
              />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
            <CalendarDays className="mx-auto h-10 w-10 text-slate-600" />
            <h3 className="mt-3 text-base font-semibold text-white">No events found</h3>
            <p className="mt-1 text-sm text-slate-400">
              {isFiltered
                ? 'Try adjusting or resetting your search filters.'
                : 'Check back soon or create a new event if you are an administrator.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                isAdmin={isAdmin}
                onBook={setBookingEvent}
                onEdit={setEditingEvent}
                onDelete={handleDelete}
                onAddSeats={setSeatsEvent}
              />
            ))}
          </div>
        )}
      </section>

      {bookingEvent && (
        <BookTicketsModal
          event={bookingEvent}
          onClose={() => setBookingEvent(null)}
          onSuccess={handleBookingSuccess}
        />
      )}

      {(showCreateModal || editingEvent) && (
        <AdminEventModal
          event={editingEvent}
          onClose={() => {
            setShowCreateModal(false);
            setEditingEvent(null);
          }}
          onSaved={handleEventSaved}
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
