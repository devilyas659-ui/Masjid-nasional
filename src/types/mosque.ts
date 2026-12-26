export const ADMIN_EMAIL = 'devaindraa29@gmail.com';

export type ActiveTab = 'beranda' | 'jumat' | 'audio' | 'infaq' | 'kajian' | 'admin';

export interface MasjidSettings {
  name: string;
  address: string;
  district: string;
  city: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  secondaryBankName?: string;
  secondaryBankAccountNumber?: string;
  offsetSubuh: number;
  offsetDzuhur: number;
  offsetAshar: number;
  offsetMaghrib: number;
  offsetIsya: number;
  welcomeNote?: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface JumatSchedule {
  id: string;
  date: string; // YYYY-MM-DD
  prayerTime: string; // HH:mm
  khatib: string;
  imam: string;
  muadzin: string;
  bilal?: string;
  theme: string;
  summary?: string;
  hallInfo?: string;
  isFeatured: boolean;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AudioCategory = 'sholawat' | 'murottal' | 'adzan' | 'doa';

export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  category: AudioCategory;
  duration: string;
  audioUrl: string;
  description?: string;
  orderIndex: number;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TransactionType = 'income' | 'expense';

export interface FinanceTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  title: string;
  amount: number;
  sourceLabel: string;
  notes?: string;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type StreamQuality = '1080p HD' | '720p HD' | 'Audio Only';

export interface KajianStream {
  id: string;
  title: string;
  speaker: string;
  topic: string;
  scheduledAt: string;
  quality: StreamQuality;
  streamUrl: string;
  isLive: boolean;
  summary?: string;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AnnouncementCategory = 'penting' | 'jumat' | 'kajian' | 'infaq' | 'umum';

export interface Announcement {
  id: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  authorName: string;
  authorId: string;
  createdAt?: { seconds?: number; toDate?: () => Date } | string | number | null;
}

export interface PrayerTimeEntry {
  key: 'imsak' | 'subuh' | 'terbit' | 'dhuha' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';
  label: string;
  arabicLabel: string;
  time: string; // HH:mm
  minutes: number;
  isObligatory: boolean;
}
