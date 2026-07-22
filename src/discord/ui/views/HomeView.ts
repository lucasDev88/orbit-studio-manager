import { MessageComponentInteraction } from "discord.js";
import { ButtonStyle, MessageFlags } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../app/ui/BaseView";
import { ViewState } from "../../../app/ui/StateManager";
import { Router } from "../../../app/ui/Router";
import { ConfigService } from "../../../domain/services/ConfigService";

const NAV_ITEMS: { id: string; label: string; emoji: string }[] = [
  { id: "products", label: "Produtos", emoji: "📦" },
  { id: "categories", label: "Categorias", emoji: "📁" },
  { id: "panels", label: "Painéis", emoji: "🖥️" },
  { id: "orders", label: "Pedidos", emoji: "🛒" },
  { id: "clients", label: "Clientes", emoji: "👤" },
  { id: "settings", label: "Configurações", emoji: "⚙️" },
  { id: "coupons", label: "Cupons", emoji: "🎟️" },
  { id: "statistics", label: "Estatísticas", emoji: "📊" },
  { id: "logs", label: "Logs", emoji: "📋" },
  { id: "utilities", label: "Utilitários", emoji: "🔧" },
];

export class HomeView extends BaseView {
  public readonly name = "home";

  private router: Router;
  private configService: ConfigService;

  constructor(factory: any, router: Router, configService: ConfigService) {
    super(factory);
    this.router = router;
    this.configService = configService;
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const config = await this.configService.getConfig(state.data.guildId);
    return { ...state, data: { ...state.data, config } };
  }

  public render(state: ViewState): ViewRenderResult {
    const config = state.data.config ?? {};
    const embedConfig = config.embeds ?? {};

    const embed = this.factory.embed({
      title: "🌌 Orbit Studio Manager",
      description:
        "Bem-vindo ao painel administrativo.\nEscolha um módulo para gerenciar.",
      footer: embedConfig.footer ?? "Orbit Studio · Painel Administrativo",
      color: embedConfig.color
        ? parseInt(embedConfig.color.replace("#", ""), 16)
        : undefined,
    });

    const rows = [];
    for (let i = 0; i < NAV_ITEMS.length; i += 3) {
      const navButtons = NAV_ITEMS.slice(i, i + 3).map((item) =>
        this.factory.button({
          customId: `orbit:nav:${this.getSessionId(state)}:${item.id}`,
          label: item.label,
          emoji: item.emoji,
          style: ButtonStyle.Secondary,
        }),
      );
      rows.push(this.factory.row(...navButtons));
    }

    return { embeds: [embed], components: rows };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const sessionId = parts[2];
    const target = parts[3];

    if (!target) return null;

    const implemented: Record<string, string> = {
      products: "products",
      categories: "categories",
      panels: "panels",
      orders: "orders",
      clients: "client_profile",
      coupons: "coupons",
      statistics: "statistics",
      logs: "logs",
      settings: "settings",
      utilities: "utilities",
    };

    if (implemented[target]) {
      await this.router.navigateTo(interaction, state.data.fullSessionId, implemented[target]);
      return null;
    }

    await interaction.deferUpdate();
    await interaction.editReply({
      content: `🚧 O módulo **${target}** ainda está em desenvolvimento.`,
    });

    return null;
  }

  private getSessionId(state: ViewState): string {
    return state.data.sessionId ?? "unknown";
  }
}
