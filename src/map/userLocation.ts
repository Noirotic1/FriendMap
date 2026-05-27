export function headingToCssRotation(deg: number): string {
  const wrapped = ((deg % 360) + 360) % 360;
  return `rotate(${wrapped}deg)`;
}

export type UserLocation = { lat: number; lng: number; accuracy: number };

export function watchPosition(
  cb: (loc: UserLocation) => void,
  err: (e: GeolocationPositionError) => void,
): () => void {
  const id = navigator.geolocation.watchPosition(
    (pos) => cb({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
    err,
    { enableHighAccuracy: true, maximumAge: 5000 },
  );
  return () => navigator.geolocation.clearWatch(id);
}

export async function requestOrientationPermission(): Promise<boolean> {
  const Anchor = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<'granted' | 'denied'> });
  if (typeof Anchor.requestPermission === 'function') {
    try {
      const result = await Anchor.requestPermission();
      return result === 'granted';
    } catch {
      return false;
    }
  }
  return true;
}

export function watchHeading(cb: (deg: number) => void): () => void {
  const handler = (e: DeviceOrientationEvent) => {
    const wk = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
    const deg = wk ?? (e.alpha != null ? 360 - e.alpha : null);
    if (deg != null) cb(deg);
  };
  window.addEventListener('deviceorientation', handler, true);
  return () => window.removeEventListener('deviceorientation', handler, true);
}
