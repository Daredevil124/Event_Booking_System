const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong');
    error.status = response.status;
    throw error;
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
};

export const eventsApi = {
  listUpcoming: () => request('/events'),
  search: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        params.append(key, String(value).trim());
      }
    });
    const qs = params.toString();
    return request(`/events/search${qs ? `?${qs}` : ''}`);
  },
  create: (payload) =>
    request('/events', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => request(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id, seats) =>
    request(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    }),
};

export const bookingsApi = {
  book: (eventId, tickets) =>
    request(`/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    }),
  myBookings: () => request('/bookings/me'),
  cancel: (bookingId) =>
    request(`/bookings/${bookingId}/cancel`, { method: 'POST' }),
};
