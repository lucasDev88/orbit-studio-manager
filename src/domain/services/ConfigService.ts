import { ConfigRepository } from "../repositories/ConfigRepository";
import { IConfig, IPixConfig } from "../models/Config";
import { Logger, LogCategory } from "../../database/utils/Logger";

export class ConfigService {
  constructor(private readonly configRepository: ConfigRepository) {}

  public async getConfig(guildId: string): Promise<IConfig> {
    return await this.configRepository.findOrCreate(guildId);
  }

  public async setPix(guildId: string, pix: IPixConfig): Promise<IConfig | null> {
    const config = await this.configRepository.setPix(guildId, pix);

    Logger.success(
      `PIX configurado para guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public async update(guildId: string, data: Partial<IConfig>): Promise<IConfig | null> {
    return await this.configRepository.update(guildId, data);
  }
}