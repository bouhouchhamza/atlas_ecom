import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const response = error.response?.data as { message?: string | string[] } | undefined;
    if (Array.isArray(response?.message)) return response.message[0] ?? 'Validation failed.';
    return response?.message ?? error.message;
  }
  return 'Something went wrong. Please try again.';
}
