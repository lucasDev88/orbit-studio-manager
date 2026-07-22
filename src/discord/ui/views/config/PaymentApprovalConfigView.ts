import {
  ButtonStyle,
  MessageComponentInteraction,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { ConfigService } from "../../../../domain/services/ConfigService";

export class PaymentApprovalConfigView extends BaseView {
  public readonly name = "payment_approval_config";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly configService: ConfigService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const config = await this.configService.getConfig(state.data.guildId);
    return { ...state, data: { ...state.data, config } };
  }

  public render(state: ViewState): ViewRenderResult {
    const config = state.data.config ?? {};
    const payments = config.payments ?? {};
    const sid = state.data.sessionId;

    const approvalStatus = payments.approvalEnabled
      ? "✅ **Ativado**"
      : "❌ **Desativado**";
    const logChannel = payments.paymentLogChannelId
      ? `<#${payments.paymentLogChannelId}>`
      : "—";

    const embed = this.factory.embed({
      title: "📋 Aprovação de Pagamentos",
      description: [
        "Configure o canal de aprovação e ative o sistema.",
        "",
        `**Canal de Aprovação:** ${logChannel}`,
        `**Sistema de Aprovação:** ${approvalStatus}`,
        "",
        "Quando ativado, pagamentos passam por aprovação da equipe",
        "antes de serem confirmados.",
      ].join("\n"),
      footer: "Orbit Studio · Configuração de Pagamentos",
    });

    const rows = [
      this.factory.row(
        this.factory.button({
          customId: `orbit:pac_edit_channel:${sid}`,
          label: "Alterar Canal",
          emoji: "📡",
          style: ButtonStyle.Primary,
        }),
        this.factory.button({
          customId: `orbit:pac_toggle:${sid}`,
          label: payments.approvalEnabled ? "Desativar" : "Ativar",
          emoji: payments.approvalEnabled ? "🔴" : "🟢",
          style: payments.approvalEnabled
            ? ButtonStyle.Danger
            : ButtonStyle.Success,
        }),
      ),
      this.factory.row(
        this.factory.button({
          customId: `orbit:back:${sid}`,
          label: "Voltar",
          emoji: "◀️",
          style: ButtonStyle.Secondary,
        }),
      ),
    ];

    return { embeds: [embed], components: rows };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const action = interaction.customId.split(":")[1];

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "pac_edit_channel") {
      const modal = this.factory.modal({
        customId: `orbit:pac_channel_submit:${state.data.sessionId}`,
        title: "Canal de Aprovação",
        fields: [
          {
            customId: "channelId",
            label: "ID do canal de aprovação",
            placeholder: "Ex: 123456789012345678",
            required: true,
            maxLength: 30,
            value:
              state.data.config?.payments?.paymentLogChannelId ?? "",
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "pac_toggle") {
      const config = state.data.config ?? {};
      const current = config.payments?.approvalEnabled ?? false;
      const updated = await this.configService.updatePayments(
        state.data.guildId,
        { approvalEnabled: !current },
      );
      state.data.config = updated;
      return state;
    }

    return state;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const channelId = interaction.fields.getTextInputValue("channelId");
    const updated = await this.configService.updatePayments(
      state.data.guildId,
      { paymentLogChannelId: channelId || undefined },
    );
    state.data.config = updated;

    const render = this.render(state);
    await interaction.deferUpdate();
    await interaction.editReply({
      embeds: render.embeds,
      components: render.components,
    });
  }
}
