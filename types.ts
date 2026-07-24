
export enum ServiceStatus {
  PENDING = 'Pendiente',
  IN_PROGRESS = 'En Proceso',
  ON_HOLD = 'En Espera',
  COMPLETED = 'Terminado',
  DELIVERED = 'Entregado',
  CANCELLED = 'Cancelado'
}

export enum DocumentType {
  RECEIPT = 'Recibo',
  TICKET = 'Ticket',
  INVOICE = 'Factura'
}

export interface Client {
  id: string;
  name: string;
  company?: string;
  phone: string;
  email: string;
  address: string;
  city: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  orderDate: string; // ISO Date string
  createdAt: string; // ISO Date string
  deliveryDate: string; // ISO Date string
  clientId: string;
  serviceType: string;
  workDescription: string; // Papel, Color, Tamaño, etc.
  documentType: DocumentType;
  documentNumber: string;
  price: number;
  advance: number;
  isPrepaid: boolean;
  totalPaid: number;
  status: ServiceStatus;
  comments: string;
  // Quote specific fields
  discount?: number;
  taxRate?: number; // e.g. 21 for 21%
  validUntil?: string; // ISO Date string
  priority?: 'Baja' | 'Media' | 'Alta';
}

export interface Appointment {
  id: string;
  clientId: string;
  date: string;
  time: string;
  serviceType: string;
  notes: string;
  status: 'Programada' | 'Realizada' | 'Cancelada';
  reminderSent?: boolean;
}

export interface SalesReport {
  totalRevenue: number;
  totalOrders: number;
  ordersByStatus: Record<string, number>;
  revenueByServiceType: Record<string, number>;
}

export interface User {
  id: string;
  name: string;
  username: string;
  password: string;
  role: 'Admin' | 'Tecnico' | 'Ventas';
  active: boolean;
}
