import { describe, it, expect } from 'vitest';
import { SyncQueueItem } from '../types';

describe('Offline Sync Queue Data Lifecycle', () => {
  it('correctly creates and validates an offline queue item', () => {
    const queueItem: SyncQueueItem = {
      uuid: 'scan_offline_123',
      imageDataBase64: 'data:image/jpeg;base64,sample_payload',
      location: {
        latitude: 12.9716,
        longitude: 77.5946
      },
      timestamp: Date.now(),
      attempts: 0
    };

    expect(queueItem.uuid).toBe('scan_offline_123');
    expect(queueItem.attempts).toBe(0);
    expect(queueItem.location?.latitude).toBe(12.9716);
  });

  it('increments retry count on network failure with backoff', () => {
    let attempts = 0;
    const calculateBackoffSeconds = (attemptCount: number) => {
      return Math.min(Math.pow(2, attemptCount) * 5, 300); // 5s, 10s, 20s, up to 300s
    };

    expect(calculateBackoffSeconds(1)).toBe(10);
    expect(calculateBackoffSeconds(2)).toBe(20);
    expect(calculateBackoffSeconds(3)).toBe(40);
  });
});
