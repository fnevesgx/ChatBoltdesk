import { CHAT_CONFIG } from '@/config/chat';
import type { RateLimiter } from '@/types/chat';

export class MessageRateLimiter {
  private state: RateLimiter = {
    count: 0,
    lastReset: Date.now()
  };

  public canMakeRequest(): boolean {
    const now = Date.now();
    const timeWindow = CHAT_CONFIG.RATE_LIMIT.TIME_WINDOW * 1000; // convert to ms

    // Reset counter if time window has passed
    if (now - this.state.lastReset >= timeWindow) {
      this.state = {
        count: 0,
        lastReset: now
      };
    }

    // Check if we're under the limit
    if (this.state.count < CHAT_CONFIG.RATE_LIMIT.MAX_MESSAGES) {
      this.state.count++;
      return true;
    }

    return false;
  }

  public getTimeUntilReset(): number {
    const now = Date.now();
    const timeWindow = CHAT_CONFIG.RATE_LIMIT.TIME_WINDOW * 1000;
    return Math.max(0, timeWindow - (now - this.state.lastReset));
  }
} 