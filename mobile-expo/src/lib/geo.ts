import { Platform } from 'react-native';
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

function getWebPosition(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve, reject) => {
    if (typeof window !== 'undefined' && !window.isSecureContext) {
      reject(
        new Error(
          'Trình duyệt iPhone/điện thoại yêu cầu mở qua đường dẫn HTTPS bảo mật mới cho phép bật GPS tự động. Khi test nội bộ HTTP, bạn có thể bấm chọn khu vực hoặc nhập địa chỉ cụ thể bên dưới.'
        )
      );
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Trình duyệt hiện tại không hỗ trợ định vị GPS.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => {
        if (err.code === 1) {
          reject(
            new Error(
              'Bạn chưa cấp quyền vị trí cho trình duyệt. Trên iPhone: vào Cài đặt → Quyền riêng tư & Bảo mật → Dịch vụ định vị → Trang web Safari → chọn "Khi dùng ứng dụng".'
            )
          );
          return;
        }
        if (err.code === 3) {
          reject(new Error('Hết thời gian chờ tín hiệu GPS. Vui lòng thử lại ở nơi thoáng sóng hoặc nhập địa chỉ thủ công.'));
          return;
        }
        reject(new Error('Không xác định được vị trí GPS lúc này. Bạn có thể chọn khu vực và nhập địa chỉ thủ công.'));
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
}

/**
 * Lay toa do GPS thong minh:
 *  1. Lay vi tri hien tai qua GPS thiet bi (ho tro rieng Web HTTPS & Native)
 *  2. Tu dong doi sang ten duong/dia chi (OpenStreetMap Nominatim nhe, timeout 3.5s)
 *  3. Goi Backend tim khu vuc gan nhat va kiem tra trong/ngoai dia ban KCN
 */
export async function detectSmartLocation(): Promise<SmartLocationResult> {
  let lat: number;
  let lng: number;

  if (Platform.OS === 'web') {
    const webPos = await getWebPosition();
    lat = webPos.lat;
    lng = webPos.lng;
  } else {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Chưa cấp quyền vị trí trên thiết bị.');
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    lat = pos.coords.latitude;
    lng = pos.coords.longitude;
  }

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
