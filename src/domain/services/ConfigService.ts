import { ConfigRepository } from "../repositories/ConfigRepository";
import {
  IConfig,
  IPixConfig,
  IChannels,
  IRoles,
  IEmbedConfig,
  IAppearance,
  IMessages,
  ITicketConfig,
  IPaymentConfig,
} from "../models/Config";
import { LogCategory, Logger } from "../../database/utils/Logger";

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const DISCORD_ID_REGEX = /^\d{17,20}$/;

interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export class ConfigService {
  constructor(private readonly configRepository: ConfigRepository) {}

  public async getConfig(guildId: string): Promise<IConfig> {
    return await this.configRepository.findOrCreate(guildId);
  }

  public async getOrCreateConfig(guildId: string): Promise<IConfig> {
    return await this.configRepository.findOrCreate(guildId);
  }

  public async createDefaultConfig(guildId: string): Promise<IConfig> {
    return await this.configRepository.createDefault(guildId);
  }

  public async update(
    guildId: string,
    data: Partial<IConfig>,
  ): Promise<IConfig | null> {
    return await this.configRepository.update(guildId, data);
  }

  public async setPix(
    guildId: string,
    pix: IPixConfig,
  ): Promise<IConfig | null> {
    const config = await this.configRepository.setPix(guildId, pix);

    Logger.success(
      `PIX configurado para guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public async updateChannels(
    guildId: string,
    channels: Partial<IChannels>,
  ): Promise<IConfig | null> {
    const config = await this.configRepository.updateSection(
      guildId,
      "channels",
      channels,
    );

    Logger.info(
      `Canais atualizados para guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public async updateRoles(
    guildId: string,
    roles: Partial<IRoles>,
  ): Promise<IConfig | null> {
    const config = await this.configRepository.updateSection(
      guildId,
      "roles",
      roles,
    );

    Logger.info(
      `Cargos atualizados para guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public async updateEmbeds(
    guildId: string,
    embeds: Partial<IEmbedConfig>,
  ): Promise<IConfig | null> {
    const config = await this.configRepository.updateSection(
      guildId,
      "embeds",
      embeds,
    );

    Logger.info(
      `Embeds atualizados para guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public async updateAppearance(
    guildId: string,
    appearance: Partial<IAppearance>,
  ): Promise<IConfig | null> {
    const config = await this.configRepository.updateSection(
      guildId,
      "appearance",
      appearance,
    );

    Logger.info(
      `Aparência atualizada para guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public async updateMessages(
    guildId: string,
    messages: Partial<IMessages>,
  ): Promise<IConfig | null> {
    const config = await this.configRepository.updateSection(
      guildId,
      "messages",
      messages,
    );

    Logger.info(
      `Mensagens atualizadas para guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public async updateTickets(
    guildId: string,
    tickets: Partial<ITicketConfig>,
  ): Promise<IConfig | null> {
    const config = await this.configRepository.updateSection(
      guildId,
      "tickets",
      tickets,
    );

    Logger.info(
      `Configuração de tickets atualizada para guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public async updatePayments(
    guildId: string,
    payments: Partial<IPaymentConfig>,
  ): Promise<IConfig | null> {
    const config = await this.configRepository.updateSection(
      guildId,
      "payments",
      payments,
    );

    Logger.info(
      `Configuração de pagamentos atualizada para guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public async resetToDefaults(guildId: string): Promise<IConfig | null> {
    const config = await this.configRepository.resetToDefaults(guildId);

    Logger.warn(
      `Configurações restauradas para padrão — guild: ${guildId}`,
      LogCategory.SYSTEM,
      "ConfigService",
    );

    return config;
  }

  public validateChannels(channels: Partial<IChannels>): ValidationResult {
    const errors: string[] = [];
    for (const [key, value] of Object.entries(channels)) {
      if (value !== null && value !== undefined && value !== "") {
        if (!DISCORD_ID_REGEX.test(value as string)) {
          errors.push(`\`${key}\`: ID inválido — deve ser um ID numérico do Discord.`);
        }
      }
    }
    return { valid: errors.length === 0, errors };
  }

  public validateRoles(roles: Partial<IRoles>): ValidationResult {
    const errors: string[] = [];
    for (const [key, value] of Object.entries(roles)) {
      if (value !== null && value !== undefined && value !== "") {
        if (!DISCORD_ID_REGEX.test(value as string)) {
          errors.push(`\`${key}\`: ID inválido — deve ser um ID numérico do Discord.`);
        }
      }
    }
    return { valid: errors.length === 0, errors };
  }

  public validateHexColors(colors: Record<string, string | null | undefined>): ValidationResult {
    const errors: string[] = [];
    for (const [key, value] of Object.entries(colors)) {
      if (value !== null && value !== undefined && value !== "") {
        if (!HEX_COLOR_REGEX.test(value as string)) {
          errors.push(`\`${key}\`: cor inválida — use formato hexadecimal (#RRGGBB).`);
        }
      }
    }
    return { valid: errors.length === 0, errors };
  }

  public validateTicketConfig(tickets: Partial<ITicketConfig>): ValidationResult {
    const errors: string[] = [];
    if (tickets.autoDeleteDays !== null && tickets.autoDeleteDays !== undefined) {
      const days = typeof tickets.autoDeleteDays === "string"
        ? parseInt(tickets.autoDeleteDays)
        : tickets.autoDeleteDays;
      if (isNaN(days) || days < 0) {
        errors.push("`autoDeleteDays`: deve ser um número positivo ou vazio.");
      }
    }
    if (tickets.autoArchiveDays !== null && tickets.autoArchiveDays !== undefined) {
      const days = typeof tickets.autoArchiveDays === "string"
        ? parseInt(tickets.autoArchiveDays)
        : tickets.autoArchiveDays;
      if (isNaN(days) || days < 1 || days > 7) {
        errors.push("`autoArchiveDays`: deve ser um número entre 1 e 7.");
      }
    }
    return { valid: errors.length === 0, errors };
  }
}
