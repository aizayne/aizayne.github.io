import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('triko_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Auth ---
export const authAPI = {
  register: (data) => api.post('/users/register', data),
  login: (data) => api.post('/users/login', data),
  getProfile: () => api.get('/users/me'),
};

// --- Bookings (Commuter) ---
export const bookingAPI = {
  fareEstimate: (data) => api.post('/bookings/fare-estimate', data),
  create: (data) => api.post('/bookings', data),
  getActive: () => api.get('/bookings/active'),
  cancel: (bookingId) => api.post(`/bookings/${bookingId}/cancel`),
  history: () => api.get('/bookings/history'),
};

// --- Driver ---
export const driverAPI = {
  goOnline: (data) => api.post('/drivers/go-online', data),
  goOffline: () => api.post('/drivers/go-offline'),
  updateLocation: (data) => api.post('/drivers/update-location', data),
  getActiveBooking: () => api.get('/drivers/active-booking'),
  accept: (bookingId) => api.post(`/drivers/accept/${bookingId}`),
  decline: (bookingId) => api.post(`/drivers/decline/${bookingId}`),
  arrived: (bookingId) => api.post(`/drivers/arrived/${bookingId}`),
  startTrip: (bookingId) => api.post(`/drivers/start-trip/${bookingId}`),
  completeTrip: (bookingId) => api.post(`/drivers/complete-trip/${bookingId}`),
  rate: (data) => api.post('/drivers/rate', data),
  history: () => api.get('/drivers/history'),
};

// --- Admin ---
export const adminAPI = {
  dashboard: () => api.get('/admin/dashboard'),
  pendingVerifications: () => api.get('/admin/verifications/pending'),
  verify: (data) => api.post('/admin/verify', data),
  allUsers: () => api.get('/admin/users'),
  allDrivers: () => api.get('/admin/drivers'),
  activeTrips: () => api.get('/admin/trips/active'),
  allTrips: () => api.get('/admin/trips'),
  deactivate: (userId) => api.post(`/admin/deactivate/${userId}`),
  logs: () => api.get('/admin/logs'),
};

export default api;
