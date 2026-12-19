const KNOWN_CITY_COORDS = {
  'new delhi': { lat: 28.6139, lng: 77.209 },
  delhi: { lat: 28.6139, lng: 77.209 },
  coimbatore: { lat: 11.0168, lng: 76.9558 },
  chennai: { lat: 13.0827, lng: 80.2707 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  mumbai: { lat: 19.076, lng: 72.8777 },
  hyderabad: { lat: 17.385, lng: 78.4867 },
  kolkata: { lat: 22.5726, lng: 88.3639 },
  pune: { lat: 18.5204, lng: 73.8567 },
  jaipur: { lat: 26.9124, lng: 75.7873 },
  ahmedabad: { lat: 23.0225, lng: 72.5714 },
  kochi: { lat: 9.9312, lng: 76.2673 },
  madurai: { lat: 9.9252, lng: 78.1198 },
  varanasi: { lat: 25.3176, lng: 82.9739 },
}

export function lookupKnownCityCoords(city) {
  if (!city) return null
  return KNOWN_CITY_COORDS[city.trim().toLowerCase()] ?? null
}

/**
 * Resolves coordinates via OpenStreetMap Nominatim with a built-in city fallback.
 */
export async function resolveVenueCoordinates(venueName, city) {
  const query = [venueName, city].filter(Boolean).join(', ').trim()
  if (!query) return null

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
    )
    if (res.ok) {
      const items = await res.json()
      if (Array.isArray(items) && items.length > 0) {
        return {
          lat: Number(Number(items[0].lat).toFixed(4)),
          lng: Number(Number(items[0].lon).toFixed(4)),
          source: 'OpenStreetMap',
        }
      }
    }
  } catch {
    // Fallback to known city coordinates when offline
  }

  const fallback = lookupKnownCityCoords(city)
  if (fallback) {
    return { ...fallback, source: 'City Lookup' }
  }
  return null
}
