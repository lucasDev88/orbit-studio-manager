import { Config, IConfig, IPixConfig } from "../models/Config";

export class ConfigRepository {
  public async findByGuild(guildId: string): Promise<IConfig | null> {
    return await Config.findOne({ guildId });
  }

  public async findOrCreate(guildId: string): Promise<IConfig> {
    const existing = await Config.findOne({ guildId });
    if (existing) return existing;
    return await this.createDefault(guildId);
  }

  public async createDefault(guildId: string): Promise<IConfig> {
    return await Config.create({ guildId });
  }

  public async update(
    guildId: string,
    data: Partial<IConfig>,
  ): Promise<IConfig | null> {
    return await Config.findOneAndUpdate({ guildId }, data, {
      new: true,
    });
  }

  public async updateSection(
    guildId: string,
    section: string,
    fields: Record<string, any>,
  ): Promise<IConfig | null> {
    const setFields: Record<string, any> = {};
    for (const [key, value] of Object.entries(fields)) {
      setFields[`${section}.${key}`] = value;
    }
    return await Config.findOneAndUpdate(
      { guildId },
      { $set: setFields },
      { new: true },
    );
  }

  public async setPix(
    guildId: string,
    pix: IPixConfig,
  ): Promise<IConfig | null> {
    return await Config.findOneAndUpdate(
      { guildId },
      { $set: { pix, "payments.pix": pix } },
      { new: true },
    );
  }

  public async resetToDefaults(guildId: string): Promise<IConfig | null> {
    await Config.findOneAndDelete({ guildId });
    return await this.createDefault(guildId);
  }
}
