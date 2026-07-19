import { MessageComponentInteraction } from "discord.js";
import { ButtonStyle } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../app/ui/BaseView";
import { ViewState } from "../../../app/ui/StateManager";
import { Router } from "../../../app/ui/Router";

export class HomeView extends BaseView {
  public readonly name = "home";

  private router: Router;

  constructor(factory: any, router: Router) {
    super(factory);
    this.router = router;
  }

  public render(state: ViewState): ViewRenderResult {
    const embed = this.factory.embed({
      title: "🌌 Orbit Studio Manager",
      description:
        "Bem-vindo ao painel administrativo.\nEscolha um módulo para gerenciar.",
      footer: "Orbit Studio · Painel Administrativo",
    });

    const row1 = this.factory.row(
      this.factory.button({
        customId: `orbit:nav:${this.getSessionId(state)}:products`,
        label: "Produtos",
        emoji: "📦",
        style: ButtonStyle.Secondary,
      }),
      this.factory.button({
        customId: `orbit:nav:${this.getSessionId(state)}:categories`,
        label: "Categorias",
        emoji: "📁",
        style: ButtonStyle.Secondary,
      }),
      this.factory.button({
        customId: `orbit:nav:${this.getSessionId(state)}:panels`,
        label: "Painéis",
        emoji: "🖥️",
        style: ButtonStyle.Secondary,
      }),
    );

    const row2 = this.factory.row(
      this.factory.button({
        customId: `orbit:nav:${this.getSessionId(state)}:orders`,
        label: "Pedidos",
        emoji: "🛒",
        style: ButtonStyle.Secondary,
      }),
      this.factory.button({
        customId: `orbit:nav:${this.getSessionId(state)}:tickets`,
        label: "Tickets",
        emoji: "🎫",
        style: ButtonStyle.Secondary,
      }),
      this.factory.button({
        customId: `orbit:nav:${this.getSessionId(state)}:settings`,
        label: "Configurações",
        emoji: "⚙️",
        style: ButtonStyle.Secondary,
      }),
    );

    return { embeds: [embed], components: [row1, row2] };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const sessionId = parts[2];
    const target = parts[3];

    if (!target) return null;

    // Navegação para os módulos — views ainda não implementadas
    // retornam aviso até a Fase 2 em diante implementá-las
    const implemented: Record<string, string> = {
      products: "products",
      categories: "categories",
      panels: "panels",
      orders: "orders",
      settings: "pix_config",
    };

    if (implemented[target]) {
      await this.router.navigateTo(interaction, state.data.fullSessionId, implemented[target]);
      return null; // Router já atualizou a mensagem
    }

    // Módulo ainda não implementado
    await interaction.followUp({
      content: `🚧 O módulo **${target}** ainda está em desenvolvimento.`,
      ephemeral: true,
    });

    return null;
  }

  /**
   * Extrai o sessionId do state.data (colocado lá pelo comando /orbit).
   */
  private getSessionId(state: ViewState): string {
    return state.data.sessionId ?? "unknown";
  }
}
