
export interface Category {
  id: string;
  name: string;
  color: string; // Base color hex
  parentId: string | null;
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  slots: string[]; // 96 slots, each containing a category ID
  reflection: string;
}

export interface SyncConfig {
  url: string;
  key: string;
  enabled: boolean;
}

export interface Statistics {
  totalMinutes: number;
  categoryDistribution: {
    categoryName: string;
    minutes: number;
    color: string;
  }[];
}
