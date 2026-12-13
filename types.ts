export type TicketStatus = 'open' | 'registered' | 'scanned';

export interface Ticket {
  id: string; // The Unique Code
  status: TicketStatus;
  location?: 'Colombo' | 'Galle';
  name?: string;
  idType?: 'National ID' | 'Postal ID' | 'Passport';
  idNumber?: string;
  emergencyContact?: string;
  whatsapp?: string;
  consent?: boolean;
  createdAt?: string;
  registeredAt?: string;
  scannedAt?: string;
}

export interface RegistrationFormData {
  name: string;
  idType: 'National ID' | 'Postal ID' | 'Passport';
  idNumber: string;
  emergencyContact: string;
  whatsapp: string;
  consent: boolean;
}