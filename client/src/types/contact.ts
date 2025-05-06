export interface Contact {
  id: string;
  username: string;
  fullName?: string;
  avatar?: string;
  source: 'whatsapp' | 'telegram' | 'instagram' | 'facebook';
  metadata?: {
    attendanceNumber?: string;
  };
} 