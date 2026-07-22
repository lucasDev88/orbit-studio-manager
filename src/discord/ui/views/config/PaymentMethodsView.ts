import { ButtonStyle, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";

const METHODS = [
  { id: "pix", label: "PIX", emoji: "💳", description: "Chave PIX manual" },
  { id: "mercadopago", label: "Mercado Pago", emoji: "🟡", description: "Integração com Mercado Pago" },
];

export class PaymentMethodsView extends BaseView {
  public readonly name = "payment_methods";

  constructor(
    factory: any,
    private readonly router: Router,
  ) {
    super(factory);
  }

  public render(state: ViewState): ViewRenderResult {
    const sid = state.data.sessionId;
    const config = state.data.config ?? {};
    const mp = config.payments?.mercadoPago ?? {};

    const embed = this.factory.embed({
      title: "💳 Métodos de Pagamento",
      description: [
        "Configure os métodos de pagamento disponíveis.",
        "",
        `**PIX:** ${config.pix?.key ? "✅ Configurado" : "❌ Não configurado"}`,
        `**Mercado Pago:** ${mp.enabled ? "✅ Ativo" : mp.accessToken ? "⏸️ Configurado (inativo)" : "❌ Não configurado"}`,
      ].join("\n"),
      footer: "Selecione um método para configurar",
    });

    const rows = METHODS.map((m) =>
      this.factory.row(
        this.factory.button({
          customId: `orbit:pm_select:${sid}:${m.id}`,
          label: m.label,
          emoji: m.emoji,
          style: ButtonStyle.Secondary,
        }),
      ),
    );

    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:back:${sid}`,
          label: "Voltar",
          emoji: "◀️",
          style: ButtonStyle.Secondary,
        }),
      ),
    );

    return { embeds: [embed], components: rows };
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

    if (action === "pm_select") {
      const method = parts[3];
      if (method === "pix") {
        await this.router.navigateTo(interaction, state.data.fullSessionId, "pix_config");
      } else if (method === "mercadopago") {
        await this.router.navigateTo(interaction, state.data.fullSessionId, "mercadopago_config");
      }
      return null;
    }

    return state;
  }
}
