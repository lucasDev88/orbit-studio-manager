export interface ViewState {
  /** Nome da View atualmente ativa nesta sessão */
  currentView: string;

  /** Stack de navegação — permite voltar para views anteriores */
  stack: string[];

  /** Dados arbitrários da sessão (categoria selecionada, página, etc.) */
  data: Record<string, any>;
}

interface SessionEntry {
  state: ViewState;
  expiresAt: number;
}

const SESSION_TTL_MS = 15 * 60 * 1000; // 15 minutos
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000; // limpeza a cada 5 minutos

export class StateManager {
  private readonly sessions = new Map<string, SessionEntry>();

  private readonly shortIdMap = new Map<string, string>();

  public registerShortId(shortId: string, fullSessionId: string): void {
    this.shortIdMap.set(shortId, fullSessionId);
  }

  public resolveFullSessionId(shortId: string): string | null {
    return this.shortIdMap.get(shortId) ?? null;
  }

  constructor() {
    setInterval(() => this.cleanup(), CLEANUP_INTERVAL_MS);
  }

  /**
   * Chave de sessão: `${userId}:${messageId}` (ADR-01 e ADR-02)
   */
  public buildKey(userId: string, messageId: string): string {
    return `${userId}:${messageId}`;
  }

  public get(sessionId: string): ViewState | null {
    const entry = this.sessions.get(sessionId);

    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.sessions.delete(sessionId);
      return null;
    }

    // Renova TTL a cada interação
    entry.expiresAt = Date.now() + SESSION_TTL_MS;
    return entry.state;
  }

  public set(sessionId: string, state: ViewState): void {
    this.sessions.set(sessionId, {
      state,
      expiresAt: Date.now() + SESSION_TTL_MS,
    });
  }

  public update(
    sessionId: string,
    partial: Partial<ViewState>,
  ): ViewState | null {
    const current = this.get(sessionId);
    if (!current) return null;

    const next: ViewState = { ...current, ...partial };
    this.set(sessionId, next);
    return next;
  }

  public delete(sessionId: string): void {
    this.sessions.delete(sessionId);
  }

  public has(sessionId: string): boolean {
    const state = this.get(sessionId); // já verifica TTL
    return state !== null;
  }

  private cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of this.sessions) {
      if (now > entry.expiresAt) {
        this.sessions.delete(key);
      }
    }
  }
}
