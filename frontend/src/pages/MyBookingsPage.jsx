import { useCallback, useEffect, useState } from 'react';
import { Ticket, Calendar, MapPin, XCircle, CheckCircle2, AlertCircle } from 'lucide-react';
import { bookingsApi } from '../api/client';
import { formatCurrency, formatDateTime, isEventPast } from '../utils/formatters';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bookingsApi.myBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (booking) => {
    if (!window.confirm(`Cancel your ${booking.tickets} ticket(s) for "${booking.event?.name}"?`)) {
      return;
    }

    setCancellingId(booking.id);
    setFeedback(null);
    try {
      const data = await bookingsApi.cancel(booking.id);
      setBookings((prev) =>
        prev.map((item) => (item.id === booking.id ? data.booking : item))
      );
      setFeedback({
        type: 'success',
        message: 'Booking cancelled and tickets returned to availability.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setCancellingId(null);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track your reserved tickets and cancel eligible bookings before an event begins.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs">
            <span className="text-slate-400">Active: </span>
            <strong className="text-emerald-400">{confirmedCount}</strong>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900 px-4 py-2 text-xs">
            <span className="text-slate-400">Total: </span>
            <strong className="text-white">{bookings.length}</strong>
          </div>
        </div>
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

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/50"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-16 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-600" />
          <h2 className="mt-3 text-base font-semibold text-white">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-400">
            Explore upcoming events and book your first ticket!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = isEventPast(booking.event?.dateTime);
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        booking.status === 'confirmed'
                          ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                          : 'border-slate-700 bg-slate-800 text-slate-400'
                      }`}
                    >
                      {booking.status}
                    </span>
                    {booking.event?.eventCode && (
                      <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-400">
                        {booking.event.eventCode}
                      </span>
                    )}
                    <span className="text-xs text-slate-500">
                      Booked {formatDateTime(booking.bookedAt)}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white">
                    {booking.event?.name || 'Event'}
                  </h3>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
                    {booking.event?.venue && (
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-4 w-4 text-indigo-400" />
                        {booking.event.venue}
                      </span>
                    )}
                    {booking.event?.dateTime && (
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-indigo-400" />
                        {formatDateTime(booking.event.dateTime)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-5 border-t border-slate-800 pt-4 sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-400">
                      {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                    </p>
                    <p className="text-xl font-extrabold text-white">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
