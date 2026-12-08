const rawBaseUrl =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

// Strip any trailing slash so endpoint paths stay consistent
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

/**
 * Wrapper around fetch for JSON requests to the MediSlot REST API.
 * Attaches Authorization Bearer header when token is provided and
 * attaches HTTP status to thrown errors for clean 401/409 handling.
 */
export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, token } = options;

  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && data.message) || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
