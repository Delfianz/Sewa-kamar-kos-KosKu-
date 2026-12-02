export type Role = 'ADMIN' | 'OWNER' | 'TENANT';
export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE';
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type InvoiceStatus = 'UNPAID' | 'AWAITING_VERIFICATION' | 'PAID';
export type ProofStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Facility {
  id: string;
  name: string;
}

export interface Property {
  id: string;
  ownerId: string;
  name: string;
  address: string;
  city: string;
  rules: string | null;
  isActive: boolean;
  createdAt: string;
  owner?: { id: string; name: string };
  _count?: { rooms: number };
}

export interface Room {
  id: string;
  propertyId: string;
  roomNumber: string;
  type: string;
  monthlyPrice: string;
  status: RoomStatus;
  photoPaths: string[];
  createdAt: string;
  property?: {
    id: string;
    ownerId: string;
    name: string;
    address: string;
    city: string;
    rules: string | null;
    isActive: boolean;
  };
  facilities: Facility[];
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorDetail {
  path: string;
  message: string;
}
