import { ConfigService } from "../ConfigService";
import { IMercadoPagoConfig } from "../../models/Config";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export interface TestConnectionResult {
  success: boolean;
  message: string;
}

export class MercadoPagoService {
  private readonly API_BASE: Record<string, string> = {
    sandbox: "https://api.mercadopago.com",
    production: "https://api.mercadopago.com",
  };

  constructor(private readonly configService: ConfigService) {}

  public async getConfig(guildId: string): Promise<IMercadoPagoConfig> {
    const config = await this.configService.getConfig(guildId);
    return config.payments?.mercadoPago ?? {
      enabled: false,
      environment: "sandbox",
    };
  }

  public async saveConfig(
    guildId: string,
    mpConfig: Partial<IMercadoPagoConfig>,
  ): Promise<IMercadoPagoConfig> {
    const sanitized: Record<string, any> = {};

    if (mpConfig.enabled !== undefined) sanitized.enabled = mpConfig.enabled;
    if (mpConfig.environment) sanitized.environment = mpConfig.environment;
    if (mpConfig.accessToken) sanitized.accessToken = mpConfig.accessToken;
    if (mpConfig.publicKey) sanitized.publicKey = mpConfig.publicKey;
    if (mpConfig.webhookSecret) sanitized.webhookSecret = mpConfig.webhookSecret;

    const updated = await this.configService.updatePayments(guildId, {
      mercadoPago: sanitized as IMercadoPagoConfig,
    });

    Logger.info(
      `Mercado Pago config atualizada para guild: ${guildId}`,
      LogCategory.PRODUCTION,
      "MercadoPagoService",
    );

    return updated?.payments?.mercadoPago ?? (sanitized as IMercadoPagoConfig);
  }

  public async testConnection(accessToken: string): Promise<TestConnectionResult> {
    if (!accessToken || accessToken.length < 10) {
      return { success: false, message: "Token de acesso inválido ou muito curto." };
    }

    try {
      const response = await fetch(
        "https://api.mercadopago.com/v1/payment_methods",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (response.ok) {
        return {
          success: true,
          message: "✅ Conexão com Mercado Pago estabelecida com sucesso!",
        };
      }

      if (response.status === 401) {
        return {
          success: false,
          message: "❌ Token de acesso inválido ou expirado. Verifique suas credenciais.",
        };
      }

      if (response.status === 403) {
        return {
          success: false,
          message: "❌ Sem permissão. Verifique se o token tem as permissões corretas.",
        };
      }

      return {
        success: false,
        message: `❌ Erro ao conectar: HTTP ${response.status}.`,
      };
    } catch (error: any) {
      Logger.error(
        `Erro ao testar conexão Mercado Pago: ${error.message}`,
        LogCategory.ERROR,
        "MercadoPagoService",
      );
      return {
        success: false,
        message: `❌ Erro de rede: ${error.message}`,
      };
    }
  }

  public maskToken(token: string | undefined | null): string {
    if (!token || token.length < 8) return "—";
    const first = token.substring(0, 4);
    const last = token.substring(token.length - 4);
    return `${first}${"•".repeat(Math.min(token.length - 8, 16))}${last}`;
  }

  public maskKey(key: string | undefined | null): string {
    if (!key || key.length < 8) return "—";
    const first = key.substring(0, 4);
    const last = key.substring(key.length - 4);
    return `${first}${"•".repeat(Math.min(key.length - 8, 12))}${last}`;
  }
}
