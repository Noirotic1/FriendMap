// See docs/superpowers/specs/2026-05-27-friendmap-design.md section 3 for full schema.
export type Role = 'Husband' | 'Wife' | 'Partner' | 'Child' | 'Pet' | 'Other';

export type Person = {
  id: string;
  name: string;
  role: Role;
  phone?: string;
  email?: string;
  age?: number;
  breed?: string;
  notes?: string;
  contactId?: string;
};

export type EntryCodeType = 'Gate' | 'Door' | 'Garage' | 'Lockbox' | 'Other';

export type EntryCode = {
  id: string;
  type: EntryCodeType;
  label?: string;
  value: string;
};

export type Pin = {
  id: string;
  lat: number;
  lng: number;
  address?: string;
  householdName?: string;
  photoFileId?: string;
  people: Person[];
  codes: EntryCode[];
  notes?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

export type Contact = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  source: 'vcard';
};

export type FriendMapFile = {
  version: 1;
  updatedAt: string;
  deviceId: string;
  pins: Pin[];
  contacts: Contact[];
  tags: string[];
};
