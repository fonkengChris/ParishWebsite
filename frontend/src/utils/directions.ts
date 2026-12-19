import type { ParishConfig } from '../types';

/**
 * A maps link that gives directions to the church: by coordinates when the parish has
 * set them, else by its address. Null when there is nothing to point at.
 */
export function directionsUrl(parish: ParishConfig): string | null {
  const { lat, lng } = parish.coordinates ?? { lat: 0, lng: 0 };
  if (lat || lng) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  const place = [parish.name, parish.contact.address || parish.neighbourhood, parish.city, parish.country]
    .filter(Boolean)
    .join(', ');
  if (!parish.contact.address && !parish.city) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`;
}

/** "tel:+237333221100" from however the number was typed. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;
