
import { Category } from './types';

// Default categories only used if localStorage is empty
export const INITIAL_CATEGORIES: Category[] = [
  { id: '1', name: '创作', color: '#3b82f6', parentId: null },
  { id: '1-1', name: '阅读', color: '#93c5fd', parentId: '1' },
  { id: '1-2', name: '写小说', color: '#1d4ed8', parentId: '1' },
  { id: '2', name: '工作', color: '#ef4444', parentId: null },
  { id: '2-1', name: '会议', color: '#fca5a5', parentId: '2' },
  { id: '2-2', name: '编码', color: '#b91c1c', parentId: '2' },
  { id: '3', name: '生活', color: '#10b981', parentId: null },
  { id: '4', name: '其它', color: '#6366f1', parentId: null },
];

export const COLOR_PALETTES = [
  { name: '蓝色', hex: '#3b82f6' },
  { name: '红色', hex: '#ef4444' },
  { name: '绿色', hex: '#10b981' },
  { name: '紫色', hex: '#a855f7' },
  { name: '粉色', hex: '#ec4899' },
  { name: '靛蓝', hex: '#6366f1' },
  { name: '橙色', hex: '#f97316' },
  { name: '琥珀', hex: '#f59e0b' },
  { name: '青色', hex: '#06b6d4' },
  { name: '玫瑰', hex: '#f43f5e' },
  { name: '深灰', hex: '#475569' },
];

export const GRID_START_HOUR = 6; 
export const SLOT_SIZE = 15; 
export const SLOTS_PER_HOUR = 4;
export const TOTAL_SLOTS = 24 * SLOTS_PER_HOUR;
