import * as Location from 'expo-location';
import { api, AreaItem } from '@/lib/api';

export interface SmartLocationResult {
  lat: number;
  lng: number;
  address: string;
  nearestArea: AreaItem | null;
  geoStatus: 'TRONG_DIA_BAN' | 'NGOAI_DIA_BAN' | 'CHUA_CO_GPS';
  communeDistanceKm: number | null;
}

/**
 * Lay toa do GPS thong minh:
 *  1. Lay vi tri hien tai qua GPS thiet bi
 *  2. Tu dong doi sang ten duong/dia chi (OpenStreetMap Nominatim nhe, timeout 3.5s)
 *  3. Goi Backend tim Khu pho/Ap gan nhat va kiem tra trong/ngoai dia ban xa
 */
export async function detectSmartLocation(): Promise<SmartLocationResult> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Chưa cấp quyền vị trí trên thiết bị.');
  }

  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });
  const lat = pos.coords.latitude;
  const lng = pos.coords.longitude;

  const [address, nearest] = await Promise.all([
    reverseGeocodeAddress(lat, lng),
    api.findNearestArea(lat, lng).catch(() => null),
  ]);

  return {
    lat,
    lng,
    address,
    nearestArea: nearest?.area ?? null,
    geoStatus: (nearest?.geoStatus as SmartLocationResult['geoStatus']) ?? 'CHUA_CO_GPS',
    communeDistanceKm: nearest?.communeDistanceKm ?? null,
  };
}

async function reverseGeocodeAddress(lat: number, lng: number): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=vi`,
      { signal: controller.signal }
    );
    if (!res.ok) return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const data = await res.json();
    const addr = data?.address;
    if (addr) {
      const parts = [
        addr.house_number,
        addr.road,
        addr.suburb || addr.quarter || addr.village,
        addr.city_district || addr.county,
        addr.city || addr.state,
      ].filter(Boolean);
      if (parts.length > 0) return parts.join(', ');
    }
    if (data?.display_name) {
      return String(data.display_name).split(',').slice(0, 4).join(',').trim();
    }
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } finally {
    clearTimeout(timer);
  }
}
