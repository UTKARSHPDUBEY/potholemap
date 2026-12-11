export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch(path, options = {}) {
  const { body, headers = {}, ...rest } = options;

  const finalHeaders = {
    'X-Requested-With': 'XMLHttpRequest',
    ...headers,
  };

  let serializedBody = body;
  if (body && typeof body === 'object' && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(body);
  }

  const response = await fetch(path, {
    credentials: 'include',
    headers: finalHeaders,
    body: serializedBody,
    ...rest,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const errPayload = data?.error || {};
    throw new ApiError(
      response.status,
      errPayload.code || 'REQUEST_FAILED',
      errPayload.message || `Request failed with status ${response.status}`,
      errPayload.details || null
    );
  }

  return data;
}
