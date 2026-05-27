import { ulid } from 'ulid';

export const newId = (): string => ulid();

const KEY = 'friendmap:device-id';
export function deviceId(): string {
  let v = localStorage.getItem(KEY);
  if (!v) {
    v = ulid();
    localStorage.setItem(KEY, v);
  }
  return v;
}
