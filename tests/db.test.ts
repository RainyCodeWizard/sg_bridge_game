import { describe, it, expect, vi } from 'vitest';
import {
  upsertUser,
  getUser,
  updateDisplayName,
  getLeaderboard,
  upsertGroup,
  recordGroupResult,
  getGroupLeaderboard,
} from '../src/db';
import type { D1Database } from '@cloudflare/workers-types';
import type { Player } from '../src/types';

// Mock D1 database that tracks queries and arguments
function makeMockDb(mockResults: Record<string, any> = {}) {
  const executed: Array<{ sql: string; args: unknown[] }> = [];

  return {
    prepare(sql: string) {
      const statement = {
        bind(...args: unknown[]) {
          return {
            run: async () => {
              executed.push({ sql, args });
              return { success: true };
            },
            first: async <T>() => {
              executed.push({ sql, args });
              for (const [key, value] of Object.entries(mockResults)) {
                if (sql.includes(key)) return value as T;
              }
              return null as T | null;
            },
            all: async <T>() => {
              executed.push({ sql, args });
              for (const [key, value] of Object.entries(mockResults)) {
                if (sql.includes(key)) return { results: value as T[] };
              }
              return { results: [] as T[] };
            },
          };
        },
        all: async <T>() => {
          executed.push({ sql, args: [] });
          for (const [key, value] of Object.entries(mockResults)) {
            if (sql.includes(key)) return { results: value as T[] };
          }
          return { results: [] as T[] };
        },
      };
      return statement;
    },
    _executed: executed,
  } as unknown as D1Database & { _executed: typeof executed };
}

describe('db.ts', () => {
  describe('upsertUser', () => {
    it('executes an INSERT ... ON CONFLICT query', async () => {
      const db = makeMockDb();
      await upsertUser(db, 123, 'JohnDoe');

      expect(db._executed).toHaveLength(1);
      const { sql, args } = db._executed[0];
      expect(sql).toContain('INSERT INTO users');
      expect(sql).toContain('ON CONFLICT(telegram_id) DO UPDATE SET display_name');
      expect(args[0]).toBe(123);
      expect(args[1]).toBe('JohnDoe');
      expect(typeof args[2]).toBe('number'); // timestamp
    });
  });

  describe('getUser', () => {
    it('executes a SELECT query and returns null if not found', async () => {
      const db = makeMockDb();
      const result = await getUser(db, 123);

      expect(db._executed).toHaveLength(1);
      const { sql, args } = db._executed[0];
      expect(sql).toContain('SELECT telegram_id, display_name');
      expect(args[0]).toBe(123);
      expect(result).toBeNull();
    });

    it('returns the user if found', async () => {
      const mockUser = { telegram_id: 123, display_name: 'JohnDoe', created_at: 1000, wins: 5, games_played: 10, elo: 1200 };
      const db = makeMockDb({ 'SELECT telegram_id': mockUser });
      const result = await getUser(db, 123);

      expect(result).toEqual(mockUser);
    });
  });

  describe('updateDisplayName', () => {
    it('executes an UPDATE query', async () => {
      const db = makeMockDb();
      await updateDisplayName(db, 123, 'NewName');

      expect(db._executed).toHaveLength(1);
      const { sql, args } = db._executed[0];
      expect(sql).toContain('UPDATE users SET display_name = ? WHERE telegram_id = ?');
      expect(args[0]).toBe('NewName');
      expect(args[1]).toBe(123);
    });
  });

  describe('getLeaderboard', () => {
    it('fetches top 5 players without caller ID', async () => {
      const mockTop = [
        { display_name: 'P1', elo: 1500, wins: 10, games_played: 20, rank: 1 },
        { display_name: 'P2', elo: 1400, wins: 8, games_played: 15, rank: 2 }
      ];
      const db = makeMockDb({ 'ORDER BY elo DESC': mockTop });
      const result = await getLeaderboard(db);

      expect(result.top).toHaveLength(2);
      expect(result.top[0].displayName).toBe('P1');
      expect(result.me).toBeNull();

      expect(db._executed).toHaveLength(1);
      expect(db._executed[0].sql).toContain('LIMIT 5');
    });

    it('fetches top 5 players and caller ID if not in top 5', async () => {
      const mockTop = [
        { display_name: 'P1', elo: 1500, wins: 10, games_played: 20, rank: 1 },
      ];
      const mockMe = { display_name: 'Me', elo: 1000, wins: 1, games_played: 5, rank: 10 };

      const db = makeMockDb({
        'LIMIT 5': mockTop,
        'telegram_id = ?': mockMe
      });

      const result = await getLeaderboard(db, 999);

      expect(result.top).toHaveLength(1);
      expect(result.me).not.toBeNull();
      expect(result.me?.rank).toBe(10);
      expect(result.me?.telegramId).toBe(999);

      expect(db._executed).toHaveLength(2);
    });
  });

  describe('upsertGroup', () => {
    it('executes an INSERT ... ON CONFLICT query', async () => {
      const db = makeMockDb();
      await upsertGroup(db, 'grp_1', 'My Group');

      expect(db._executed).toHaveLength(1);
      const { sql, args } = db._executed[0];
      expect(sql).toContain('INSERT INTO groups');
      expect(sql).toContain('ON CONFLICT(group_id) DO UPDATE SET group_name');
      expect(args[0]).toBe('grp_1');
      expect(args[1]).toBe('My Group');
    });
  });

  describe('recordGroupResult', () => {
    it('records stats only for group members with telegram IDs', async () => {
      const db = makeMockDb();
      const players: Player[] = [
        { id: 'tg_1', name: 'P1', seat: 0, connected: true, isGroupMember: true },
        { id: 'tg_2', name: 'P2', seat: 1, connected: true, isGroupMember: false }, // Not a member
        { id: 'guest_1', name: 'P3', seat: 2, connected: true, isGroupMember: true }, // Guest
        { id: 'tg_3', name: 'P4', seat: 3, connected: true, isGroupMember: true },
      ];

      await recordGroupResult(db, 'grp_1', players, [0, 2]); // seat 0 and 2 won

      expect(db._executed).toHaveLength(2); // Only tg_1 and tg_3 processed

      const args0 = db._executed[0].args; // tg_1 (won)
      expect(args0[0]).toBe('grp_1');
      expect(args0[1]).toBe(1); // telegram_id
      expect(args0[2]).toBe(1); // won = 1

      const args1 = db._executed[1].args; // tg_3 (lost)
      expect(args1[0]).toBe('grp_1');
      expect(args1[1]).toBe(3); // telegram_id
      expect(args1[2]).toBe(0); // won = 0
    });
  });

  describe('getGroupLeaderboard', () => {
    it('fetches top 5 group players', async () => {
      const mockTop = [
        { display_name: 'P1', elo: 1500, wins: 10, games_played: 20, rank: 1 },
      ];
      const db = makeMockDb({ 'LIMIT 5': mockTop });
      const result = await getGroupLeaderboard(db, 'grp_1');

      expect(result.top).toHaveLength(1);
      expect(result.me).toBeNull();

      expect(db._executed).toHaveLength(1);
      expect(db._executed[0].args[0]).toBe('grp_1');
    });
  });
});
