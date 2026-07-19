import {
  ButtonStyle,
  MessageComponentInteraction,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { StateManager, ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { ConfigService } from "../../../../domain/services/ConfigService";

export class PixConfigView extends BaseView {
  public readonly name = "pix_config";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly configService: ConfigService,
    private readonly stateManager: StateManager,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const config = await this.configService.getConfig(state.data.guildId);
    return { ...state, data: { ...state.data, config } };
  }

  public render(state: ViewState): ViewRenderResult {
    const { config } = state.data;
    const sid = state.data.sessionId;
    const pix = config?.pix;

    const typeLabels: Record<string, string> = {
      cpf: "CPF",
      email: "E-mail",
      phone: "Telefone",
      random: "Chave Aleatória",
    };

    const embed = this.factory.embed({
      title: "💳 Configuração PIX",
      description: pix?.key
        ? [
            `**Chave:** \`${pix.key}\``,
            `**Tipo:** ${typeLabels[pix.keyType] ?? pix.keyType}`,
            `**Titular:** ${pix.holderName}`,
            `**Banco:** ${pix.bank}`,
          ].join("\n")
        : "Nenhuma chave PIX configurada.\nClique em **Configurar PIX** para adicionar.",
      footer: "Orbit Studio · Configurações de Pagamento",
    });

    const rows = [
      this.factory.row(
        this.factory.button({
          customId: `orbit:pix_form_open:${sid}`,
          label: pix?.key ? "Editar PIX" : "Configurar PIX",
          emoji: "✏️",
          style: ButtonStyle.Primary,
        }),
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

    if (action === "pix_form_open") {
      const { config } = state.data;
      const modal = this.factory.modal({
        customId: `orbit:pix_form_submit:${state.data.sessionId}`,
        title: "Configurar PIX",
        fields: [
          {
            customId: "key",
            label: "Chave PIX",
            placeholder: "Ex: seuemail@email.com",
            required: true,
            maxLength: 200,
            value: config?.pix?.key ?? "",
          },
          {
            customId: "keyType",
            label: "Tipo (cpf, email, phone, random)",
            placeholder: "random",
            required: true,
            maxLength: 10,
            value: config?.pix?.keyType ?? "random",
          },
          {
            customId: "holderName",
            label: "Nome do Titular",
            placeholder: "Ex: João Silva",
            required: true,
            maxLength: 100,
            value: config?.pix?.holderName ?? "",
          },
          {
            customId: "bank",
            label: "Banco",
            placeholder: "Ex: Nubank",
            required: true,
            maxLength: 50,
            value: config?.pix?.bank ?? "",
          },
        ],
      });

      await interaction.showModal(modal);
      return null;
    }

    return state;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const key = interaction.fields.getTextInputValue("key");
    const keyType = interaction.fields.getTextInputValue("keyType") as any;
    const holderName = interaction.fields.getTextInputValue("holderName");
    const bank = interaction.fields.getTextInputValue("bank");

    const config = await this.configService.setPix(state.data.guildId, {
      key,
      keyType,
      holderName,
      bank,
    });

    state.data.config = config;
    this.stateManager.set(state.data.fullSessionId, state);

    const render = this.render(state);
    await interaction.deferUpdate();
    await interaction.editReply({ embeds: render.embeds, components: render.components });
  }
}