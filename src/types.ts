export type ServiceCategory = 'login' | 'junk';

export type TriageStatus = 'active' | 'unsure' | 'kept' | 'deleted';

export type DeleteDifficulty = 'easy' | 'medium' | 'hard' | 'impossible';

export type TimelinePreset = 'all' | '1y' | '5y' | 'custom';

export interface TimelineFilter {
  preset: TimelinePreset;
  after?: string; // YYYY-MM-DD
  before?: string; // YYYY-MM-DD
}

export interface DiscoveredService {
  id: string; // root domain, e.g. "spotify.com"
  domain: string;
  name: string;
  description: string;
  category: ServiceCategory;
  firstSeen: number; // epoch ms (earliest email = approx. when you signed up)
  lastSeen: number; // epoch ms
  emailCount: number;
  senderEmails: string[];
  deleteUrl?: string;
  difficulty?: DeleteDifficulty;
  deleteNotes?: string;
  consequence?: string;
  unsubscribeUrl?: string;
  unsubscribeMailto?: string;
  oneClickUnsubscribe?: boolean;
  status: TriageStatus;
  actionNote?: string;
}

export interface ScanProgress {
  bytesRead: number;
  totalBytes: number;
  emailsParsed: number;
  isScanning: boolean;
  isComplete: boolean;
  fileName?: string;
  error?: string;
}
