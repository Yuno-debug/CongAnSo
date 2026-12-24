import jsQR from 'jsqr';
import {
  BinaryBitmap,
  DecodeHintType,
  GlobalHistogramBinarizer,
  HybridBinarizer,
  QRCodeReader,
  RGBLuminanceSource,
} from '@zxing/library';

const zxingReader = new QRCodeReader();
const zxingHints = new Map<DecodeHintType, unknown>();
zxingHints.set(DecodeHintType.TRY_HARDER, true);
zxingHints.set(DecodeHintType.CHARACTER_SET, 'UTF-8');

/**
 * Giai ma 1 frame/vung anh bang ZXing (HybridBinarizer + TRY_HARDER chong choi the nhua CCCD)
 * ket hop jsQR du phong. Chay 100% cuc bo tren thiet bi.
 */
export function decodeQrFromImageData(imageData: ImageData, boostContrast = false): string | null {
  const { data, width, height } = imageData;
  if (width < 40 || height < 40) return null;

  // 1. Chuyen sang mang xam 1 byte/pixel (chuan dau vao cho ZXing RGBLuminanceSource)
  const gray = new Uint8ClampedArray(width * height);
  let minL = 255;
  let maxL = 0;

  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    const lum = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
    gray[i] = lum;
    if (lum < minL) minL = lum;
    if (lum > maxL) maxL = lum;
  }

  // Tang tuong phan cuc bo khi the CCCD bi bong den / thieu sang
  if (boostContrast && maxL > minL + 10) {
    const range = maxL - minL;
    for (let i = 0; i < gray.length; i++) {
      const stretched = ((gray[i] - minL) * 255) / range;
      // Day manh den/trang giup ma QR day dac tren CCCD sac net hon
      gray[i] = stretched < 115 ? Math.max(0, stretched * 0.72) : Math.min(255, stretched * 1.18);
    }
  }

  // 2. Thu ZXing HybridBinarizer (rat manh voi anh sang khong deu & bong nhua the CCCD)
  const source = new RGBLuminanceSource(gray, width, height);
  try {
    const res = zxingReader.decode(new BinaryBitmap(new HybridBinarizer(source)), zxingHints);
    if (res?.getText()) return res.getText();
  } catch {}

  // 3. Thu ZXing GlobalHistogramBinarizer (tot cho anh chup gan co nen dong nhat)
  try {
    const res = zxingReader.decode(new BinaryBitmap(new GlobalHistogramBinarizer(source)), zxingHints);
    if (res?.getText()) return res.getText();
  } catch {}

  // 4. Du phong jsQR
  const jsRes = jsQR(data, width, height, { inversionAttempts: 'attemptBoth' });
  if (jsRes?.data) return jsRes.data;

  return null;
}

/**
 * Quet anh chup the CCCD do phan giai cao (12MP iPhone) bang chien luoc da vung:
 * - Giu do phan giai cao o 6 vung (toan anh, giua, goc phai tren noi in QR CCCD, va 3 goc con lai)
 * - Giai ma ngay khi bat duoc o vung dau tien (thuong < 200ms)
 * - Neu anh loe sang -> tu dong chay luot tang tuong phan.
 */
export async function decodeQrFromPhotoFile(file: File): Promise<string | null> {
  const img = await loadHtmlImage(file);

  // 1. Neu trinh duyet co san BarcodeDetector phan cung -> thu truoc (sieu nhanh)
  const win = window as unknown as {
    BarcodeDetector?: new (opts: { formats: string[] }) => {
      detect: (src: HTMLImageElement) => Promise<{ rawValue?: string }[]>;
    };
  };
  if (win.BarcodeDetector) {
    try {
      const detector = new win.BarcodeDetector({ formats: ['qr_code'] });
      const hits = await detector.detect(img);
      const found = hits.find((h) => h.rawValue)?.rawValue;
      if (found) return found;
    } catch {}
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;

  // Danh sach vung cat uu tien (sx, sy, sw, sh, maxOutWidth)
  const zones: [number, number, number, number, number][] = [
    // Vung 1: Trung tam 65% (khi can bo dua camera lai gan ma QR)
    [iw * 0.175, ih * 0.175, iw * 0.65, ih * 0.65, 1100],
    // Vung 2: Toan anh o do phan giai cao 1800px (khi chup nguyen the CCCD)
    [0, 0, iw, ih, 1800],
    // Vung 3: Goc tren-phai 55% (vi tri in ma QR chuan tren the CCCD gan chip)
    [iw * 0.45, 0, iw * 0.55, ih * 0.55, 1100],
    // Vung 4: Goc tren-trai 55% (phong truong hop chup xoay ngang/doc)
    [0, 0, iw * 0.55, ih * 0.55, 1100],
    // Vung 5: Goc duoi-phai 55%
    [iw * 0.45, ih * 0.45, iw * 0.55, ih * 0.55, 1100],
    // Vung 6: Goc duoi-trai 55%
    [0, ih * 0.45, iw * 0.55, ih * 0.55, 1100],
  ];

  // Luot 1: Giai ma truc tiep (nhanh)
  for (const [sx, sy, sw, sh, maxW] of zones) {
    const imgData = extractRegion(ctx, canvas, img, sx, sy, sw, sh, maxW);
    const hit = decodeQrFromImageData(imgData, false);
    if (hit) return hit;
  }

  // Luot 2: Tang tuong phan manh (chong choi den / the CCCD mo)
  for (const [sx, sy, sw, sh, maxW] of zones.slice(0, 4)) {
    const imgData = extractRegion(ctx, canvas, img, sx, sy, sw, sh, maxW);
    const hit = decodeQrFromImageData(imgData, true);
    if (hit) return hit;
  }

  return null;
}

function extractRegion(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  maxW: number
): ImageData {
  const scale = Math.min(1, maxW / Math.max(sw, sh));
  const dw = Math.max(60, Math.round(sw * scale));
  const dh = Math.max(60, Math.round(sh * scale));
  canvas.width = dw;
  canvas.height = dh;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);
  return ctx.getImageData(0, 0, dw, dh);
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}
