import { apiFetch } from './client.js';

export function fetchCurrentUser() {
  return apiFetch('/api/auth/me', { method: 'GET' });
}

export function registerAccount(payload) {
  return apiFetch('/api/auth/register', {
    method: 'POST',
    body: payload,
  });
}

export function loginAccount(payload) {
  return apiFetch('/api/auth/login', {
    method: 'POST',
    body: payload,
  });
}

export function logoutAccount() {
  return apiFetch('/api/auth/logout', {
    method: 'POST',
  });
}
