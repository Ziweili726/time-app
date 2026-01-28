
import { Category, DayLog, SyncConfig } from './types';

export class SupabaseService {
  private config: SyncConfig;

  constructor(config: SyncConfig) {
    this.config = config;
  }

  private async request(path: string, method: string = 'GET', body?: any) {
    if (!this.config.enabled || !this.config.url || !this.config.key) return null;
    
    const baseUrl = this.config.url.replace(/\/$/, '');
    const url = `${baseUrl}/rest/v1/${path}`;
    
    const headers: Record<string, string> = {
      'apikey': this.config.key,
      'Authorization': `Bearer ${this.config.key}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=representation'
    };

    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
      });
      
      if (!response.ok) {
        const errorDetail = await response.json().catch(() => ({ message: 'Unknown Error' }));
        console.error('Supabase Error:', response.status, errorDetail);
        
        // 针对小白用户的友好错误提示
        if (response.status === 404) throw new Error('找不到数据库表 (404)。请确保在 Supabase 中运行了 SQL 脚本创建表。');
        if (response.status === 401 || response.status === 403) throw new Error('API Key 无效或 RLS 权限被拒绝 (401/403)。');
        throw new Error(`云端错误 (${response.status}): ${errorDetail.message || '请求失败'}`);
      }
      
      return await response.json();
    } catch (e: any) {
      if (e.message.includes('Failed to fetch')) throw new Error('网络连接失败，请检查 URL 是否正确或是否有墙。');
      throw e;
    }
  }

  async saveAll(logs: Record<string, DayLog>, categories: Category[]) {
    return this.request('chronos_data?id=eq.user_data', 'PATCH', { 
      data: JSON.stringify({ logs, categories }) 
    });
  }

  async fetchAll() {
    const result = await this.request('chronos_data?id=eq.user_data', 'GET');
    if (result && result.length > 0) {
      try {
        return typeof result[0].data === 'string' ? JSON.parse(result[0].data) : result[0].data;
      } catch (e) {
        return null;
      }
    }
    return null;
  }
}
