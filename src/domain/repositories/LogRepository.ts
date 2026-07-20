import { LogEntry, ILogEntry, LogCategory } from "../models/LogEntry";

export interface LogFilter {
  category?: LogCategory;
  guildId?: string;
  userId?: string;
  limit?: number;
  skip?: number;
}

export class LogRepository {
  public async create(data: Partial<ILogEntry>): Promise<ILogEntry> {
    return await LogEntry.create(data);
  }

  public async findByFilter(filter: LogFilter): Promise<ILogEntry[]> {
    const query: Record<string, any> = {};

    if (filter.category) query.category = filter.category;
    if (filter.guildId) query.guildId = filter.guildId;
    if (filter.userId) query.userId = filter.userId;

    return await LogEntry.find(query)
      .sort({ createdAt: -1 })
      .skip(filter.skip ?? 0)
      .limit(filter.limit ?? 50);
  }

  public async countByFilter(filter: LogFilter): Promise<number> {
    const query: Record<string, any> = {};

    if (filter.category) query.category = filter.category;
    if (filter.guildId) query.guildId = filter.guildId;
    if (filter.userId) query.userId = filter.userId;

    return await LogEntry.countDocuments(query);
  }

  public async getCategories(guildId?: string): Promise<LogCategory[]> {
    const match: Record<string, any> = {};
    if (guildId) match.guildId = guildId;

    const result = await LogEntry.distinct("category", match);
    return result as LogCategory[];
  }
}
