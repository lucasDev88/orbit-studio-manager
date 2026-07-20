import { LogRepository, LogFilter } from "../repositories/LogRepository";
import { ILogEntry, LogCategory } from "../models/LogEntry";

export class LogService {
  constructor(private readonly logRepository: LogRepository) {}

  public async log(data: {
    category: LogCategory;
    message: string;
    context?: string;
    userId?: string;
    guildId?: string;
    metadata?: Record<string, any>;
  }): Promise<ILogEntry> {
    return await this.logRepository.create(data);
  }

  public async findByFilter(filter: LogFilter): Promise<ILogEntry[]> {
    return await this.logRepository.findByFilter(filter);
  }

  public async countByFilter(filter: LogFilter): Promise<number> {
    return await this.logRepository.countByFilter(filter);
  }

  public async getCategories(guildId?: string): Promise<LogCategory[]> {
    return await this.logRepository.getCategories(guildId);
  }
}
