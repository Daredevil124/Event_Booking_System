import { useState } from 'react';
import { X, Ticket, Minus, Plus } from 'lucide-react';
import { bookingsApi } from '../api/client';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export default function BookTicketsModal({ event, onClose, onSuccess }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!event) return null;

  const maxTickets = Math.max(1, event.seatsAvailable);
  const totalPrice = (Number(event.ticketPrice) || 0) * tickets;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await bookingsApi.book(event.id, Number(tickets));
      onSuccess(data.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Book Tickets</h2>
              <p className="text-xs text-slate-400">{event.eventCode}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="font-semibold text-white">{event.name}</p>
          <p className="mt-1 text-xs text-slate-400">
            {event.venue} · {formatDateTime(event.dateTime)}
          </p>
          <p className="mt-2 text-xs font-medium text-indigo-300">
            {event.seatsAvailable} seats available · {formatCurrency(event.ticketPrice)} each
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Number of Tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTickets((t) => Math.max(1, t - 1))}
                className="rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-slate-200 hover:bg-slate-700"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                min={1}
                max={maxTickets}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setTickets(Number.isNaN(val) ? 1 : Math.max(1, val));
                }}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-center text-base font-bold text-white focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setTickets((t) => Math.min(maxTickets, t + 1))}
                className="rounded-xl border border-slate-700 bg-slate-800 p-2.5 text-slate-200 hover:bg-slate-700"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-indigo-500/10 px-4 py-3 ring-1 ring-indigo-500/20">
            <span className="text-sm font-medium text-indigo-200">Total Amount</span>
            <span className="text-xl font-extrabold text-white">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
