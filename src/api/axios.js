import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Send the saved token with every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hp_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If a logged-in user's token expires, send them to the login page
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('hp_token')) {
      localStorage.removeItem('hp_token');
      localStorage.removeItem('hp_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Turns an API error into a readable message
export const errMsg = (err) =>
  err.response?.data?.details?.[0]?.message ||
  err.response?.data?.message ||
  'Something went wrong';

export default api;