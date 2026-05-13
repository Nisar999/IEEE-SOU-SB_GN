/**
 * Geocodes a location using OpenStreetMap's Nominatim API.
 * @param {string} query - The search query (e.g., "Company, City, Country").
 * @returns {Promise<{lat: number, lng: number} | null>}
 */
export async function geocode(query) {
  try {
    const encodedQuery = encodeURIComponent(query);
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodedQuery}&format=json&limit=1`,
      {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'IEEE-Global-Connect-App' // Required by Nominatim policy
        }
      }
    );

    if (!response.ok) {
      throw new Error(`Geocoding failed: ${response.statusText}`);
    }

    const data = await response.json();
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      };
    }
    return null;
  } catch (error) {
    console.error('Geocoding error:', error);
    return null;
  }
}

/**
 * Extracts lat/lng from a Google Maps URL.
 * Supports: https://www.google.com/maps/@23.1077,72.5936,15z
 * @param {string} url 
 * @returns {{lat: number, lng: number} | null}
 */
export function extractCoordsFromGoogleMaps(url) {
  if (!url) return null;
  // Regex for @lat,lng
  const regex = /@(-?\d+\.\d+),(-?\d+\.\d+)/;
  const match = url.match(regex);
  if (match && match.length >= 3) {
    return {
      lat: parseFloat(match[1]),
      lng: parseFloat(match[2])
    };
  }
  return null;
}

/**
 * Validates a city + country combination.
 * @param {string} city 
 * @param {string} country 
 * @returns {Promise<boolean>}
 */
export async function validateLocation(city, country) {
  const query = `${city}, ${country}`;
  const result = await geocode(query);
  return result !== null;
}
