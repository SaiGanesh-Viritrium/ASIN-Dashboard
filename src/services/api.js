/**
 * Fetches ASIN performance data from the API.
 * @param {string} token - Google ID token for Authorization header.
 * @param {number} [months=10] - Number of months of data to retrieve.
 * @returns {Promise<Array>} Array of ASIN data rows.
 */

// In production (GitHub Pages), REACT_APP_API_URL points to the Render backend.
// In local dev, it's empty so the CRA proxy handles /api/* requests.
const BASE_URL = process.env.REACT_APP_API_URL || '';

export async function fetchAsinData(token, months = 10) {
  const response = await fetch(`${BASE_URL}/api/asin-data?months=${months}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error('SESSION_EXPIRED');
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return response.json();
}
