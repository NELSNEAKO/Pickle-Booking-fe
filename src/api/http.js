import axios from 'axios';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 15000,
});

export function errorMessage(err) {
  if (err?.response?.data?.error) return err.response.data.error;
  if (err?.response) return 'Something went wrong. Please try again.';
  return "Can't reach the server. Please check your connection.";
}

export function errorCode(err) {
  return err?.response?.data?.code;
}
