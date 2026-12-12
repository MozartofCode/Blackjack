// Ranked Daily Table: every action goes to the `daily` Edge Function, which
// holds the shoe. The client only ever sees the public view.
import type { HumanAction, StepResult, TableDriver } from '../game/driver';
import type { RankInfo } from '../components/Dashboard';
import { callDaily } from './supabase';

interface DailyResponse extends StepResult {
  day: string;
  status: 'playing' | 'finished';
  rank?: RankInfo;
}

export class RemoteDailyDriver implements TableDriver {
  mode = 'daily' as const;
  ranked = true;
  humanSeat = 2;
  private rank: RankInfo | null = null;

  constructor(public day: string) {}

  private async call(body: Record<string, unknown>): Promise<DailyResponse> {
    const data = await callDaily<DailyResponse>(body);
    if (data.rank) this.rank = data.rank;
    this.day = data.day;
    return data;
  }

  private started = false;

  /** Also used to recover after a lost connection: returns the game as the server has it. */
  async start() {
    const before = this.day;
    const data = await this.call({ op: 'start' });
    // Reconnected after that table closed: load the new day from scratch.
    if (this.started && data.day !== before) location.reload();
    this.started = true;
    return data;
  }

  act(action: HumanAction) {
    return this.call({ op: 'act', day: this.day, action });
  }

  async finish(): Promise<RankInfo | null> {
    return this.rank;
  }
}
