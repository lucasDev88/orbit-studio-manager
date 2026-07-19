import { Config, IConfig, IPixConfig } from "../models/Config";

export class ConfigRepository {
  public async findByGuild(guildId: string): Promise<IConfig | null> {
    return await Config.findOne({ guildId });
  }

  public async findOrCreate(guildId: string): Promise<IConfig> {
    const existing = await Config.findOne({ guildId });
    if (existing) return existing;
    return await Config.create({ guildId });
  }

  public async update(guildId: string, data: Partial<IConfig>): Promise<IConfig | null> {
    return await Config.findOneAndUpdate(
      { guildId },
      data,
      { new: true, upsert: true },
    );
  }

  public async setPix(guildId: string, pix: IPixConfig): Promise<IConfig | null> {
    return await Config.findOneAndUpdate(
      { guildId },
      { pix },
      { new: true, upsert: true },
    );
  }
}