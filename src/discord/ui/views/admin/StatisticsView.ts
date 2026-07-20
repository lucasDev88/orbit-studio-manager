import { ButtonStyle, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { StatisticsService } from "../../../../domain/services/StatisticsService";

export class StatisticsView extends BaseView {
  public readonly name = "statistics";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly statisticsService: StatisticsService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    try {
      const stats = await this.statisticsService.getDashboard(
        state.data.guildId,
      );
      return { ...state, data: { ...state.data, stats, error: null } };
    } catch (err: any) {
      return { ...state, data: { ...state.data, stats: null, error: err.message } };
    }
  }

  public render(state: ViewState): ViewRenderResult {
    const { stats, error } = state.data;
    const sid = state.data.sessionId;

    if (error) {
      return {
        embeds: [
          this.factory.embed({
            title: "❌ Erro ao carregar estatísticas",
            description: error,
          }),
        ],
        components: [
          this.factory.row(
            this.factory.button({
              customId: `orbit:stats_refresh:${sid}`,
              label: "Tentar novamente",
              emoji: "🔄",
              style: ButtonStyle.Primary,
            }),
            this.factory.button({
              customId: `orbit:back:${sid}`,
              label: "Voltar",
              emoji: "◀️",
              style: ButtonStyle.Secondary,
            }),
          ),
        ],
      };
    }

    if (!stats) {
      return {
        embeds: [this.factory.embed({ title: "📊 Carregando estatísticas..." })],
        components: [],
      };
    }

    const periodStart = new Date(stats.period.periodStart).toLocaleDateString("pt-BR");
    const periodEnd = new Date(stats.period.periodEnd).toLocaleDateString("pt-BR");
    const avgCompletion = stats.averageCompletionDays;

    const embed = this.factory.embed({
      title: "📊 Dashboard Estatístico",
      description: [
        `**📅 Período:** ${periodStart} — ${periodEnd}`,
        "",
        "**📦 Pedidos**",
        `Total: **${stats.period.totalOrders}**`,
        `Concluídos: **${stats.period.completedOrders}**`,
        `Cancelados: **${stats.period.cancelledOrders}**`,
        `Receita: **R$ ${stats.period.totalRevenue.toFixed(2)}**`,
        `Ticket médio: **R$ ${stats.period.averageTicket.toFixed(2)}**`,
        `Tempo médio: **${avgCompletion > 0 ? `${avgCompletion} dias` : "—"}**`,
        "",
        "**👥 Clientes**",
        `Ativos: **${stats.activeCustomers}**`,
        `Recorrentes: **${stats.returningCustomers.count} (${stats.returningCustomers.percentage}%)**`,
        "",
        "**🎫 Tickets**",
        `Abertos: **${stats.ticketStats.open}**`,
        `Reclamados: **${stats.ticketStats.claimed}**`,
        `Fechados: **${stats.ticketStats.closed}**`,
        `Arquivados: **${stats.ticketStats.archived}**`,
        "",
        "**💳 Pagamentos**",
        `Pendentes: **${stats.paymentStats.pending}** (R$ ${stats.paymentStats.totalPendingValue.toFixed(2)})`,
        `Confirmados: **${stats.paymentStats.confirmed}** (R$ ${stats.paymentStats.totalConfirmedValue.toFixed(2)})`,
      ].join("\n"),
      footer: "Orbit Studio · Painel Administrativo",
    });

    const bestSellingDescription =
      stats.bestSellingServices.length > 0
        ? stats.bestSellingServices
            .slice(0, 5)
            .map(
              (s: { name: string; count: number; revenue: number }, i: number) =>
                `${i + 1}. **${s.name}** — ${s.count} pedido(s) — R$ ${s.revenue.toFixed(2)}`,
            )
            .join("\n")
        : "Nenhum dado disponível.";

    const bestSellingEmbed = this.factory.embed({
      title: "🏆 Serviços Mais Vendidos",
      description: bestSellingDescription,
    });

    const rows = [];

    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:stats_refresh:${sid}`,
          label: "Atualizar",
          emoji: "🔄",
          style: ButtonStyle.Primary,
        }),
        this.factory.button({
          customId: `orbit:back:${sid}`,
          label: "Voltar",
          emoji: "◀️",
          style: ButtonStyle.Secondary,
        }),
      ),
    );

    return {
      embeds: [embed, bestSellingEmbed],
      components: rows,
    };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const action = parts[1];

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "stats_refresh") {
      try {
        const stats = await this.statisticsService.getDashboard(
          state.data.guildId,
        );
        return { ...state, data: { ...state.data, stats, error: null } };
      } catch (err: any) {
        return {
          ...state,
          data: { ...state.data, stats: null, error: err.message },
        };
      }
    }

    return state;
  }
}
