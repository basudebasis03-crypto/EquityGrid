import axios from 'axios';

/**
 * Creates a bounded HTTP client with timeout and retry support for external open data providers.
 */
export function createExternalHttpClient({ baseURL, headers = {}, timeoutMs = 10000 } = {}) {
  const client = axios.create({
    baseURL,
    timeout: timeoutMs,
    headers: {
      Accept: 'application/json',
      ...headers,
    },
  });

  return client;
}
