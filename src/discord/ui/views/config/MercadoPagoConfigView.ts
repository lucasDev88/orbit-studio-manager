import {
  ButtonStyle,
  MessageComponentInteraction,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { StateManager, ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { MercadoPagoService } from "../../../../domain/services/mercadopago/MercadoPagoService";

export class MercadoPagoConfigView extends BaseView {
  public readonly name = "mercadopago_config";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly mercadopagoService: MercadoPagoService,
    private readonly stateManager: StateManager,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const mpConfig = await this.mercadopagoService.getConfig(state.data.guildId);
    return { ...state, data: { ...state.data, mpConfig, connectionTest: null } };
  }

  public render(state: ViewState): ViewRenderResult {
    const sid = state.data.sessionId;
    const mp = state.data.mpConfig ?? {};
    const testResult = state.data.connectionTest;

    const statusEmoji = mp.enabled ? "✅" : mp.accessToken ? "⏸️" : "❌";
    const statusText = mp.enabled
      ? "Integração ativa"
      : mp.accessToken
        ? "Configurado (desativado)"
        : "Não configurado";

    const description = [
      `**Status:** ${statusEmoji} ${statusText}`,
      `**Ambiente:** ${mp.environment === "production" ? "Produção" : "Sandbox (Teste)"}`,
      "",
      "**Credenciais**",
      `**Access Token:** ${this.mercadopagoService.maskToken(mp.accessToken)}`,
      `**Public Key:** ${this.mercadopagoService.maskKey(mp.publicKey)}`,
    ];

    if (testResult) {
      description.push("", testResult.message);
    }

    const embed = this.factory.embed({
      title: "🟡 Mercado Pago",
      description: description.join("\n"),
      footer: "Orbit Studio · Configurações de Pagamento",
      color: testResult?.success ? 0x22c55e : testResult && !testResult.success ? 0xef4444 : undefined,
    });

    const rows = [];

    const mainRow = [
      this.factory.button({
        customId: `orbit:mp_edit:${sid}`,
        label: "Editar Credenciais",
        emoji: "✏️",
        style: ButtonStyle.Primary,
      }),
      this.factory.button({
        customId: `orbit:mp_toggle:${sid}`,
        label: mp.enabled ? "Desativar" : "Ativar",
        emoji: mp.enabled ? "🔴" : "🟢",
        style: mp.enabled ? ButtonStyle.Danger : ButtonStyle.Success,
      }),
    ];

    if (mp.accessToken) {
      mainRow.push(
        this.factory.button({
          customId: `orbit:mp_test:${sid}`,
          label: "Testar Conexão",
          emoji: "🔌",
          style: ButtonStyle.Secondary,
        }),
      );
    }

    rows.push(this.factory.row(...mainRow));

    if (mp.accessToken) {
      rows.push(
        this.factory.row(
          this.factory.button({
            customId: `orbit:mp_environment:${sid}`,
            label: `Alternar para ${mp.environment === "sandbox" ? "Produção" : "Sandbox"}`,
            emoji: "🔄",
            style: ButtonStyle.Secondary,
          }),
        ),
      );
    }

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

    if (action === "mp_edit") {
      const mp = state.data.mpConfig ?? {};
      const modal = this.factory.modal({
        customId: `orbit:mp_form_submit:${state.data.sessionId}`,
        title: "Credenciais Mercado Pago",
        fields: [
          {
            customId: "accessToken",
            label: "Access Token",
            placeholder: "APP_USR-xxx ou TEST-xxx",
            required: true,
            maxLength: 100,
            value: "",
          },
          {
            customId: "publicKey",
            label: "Public Key",
            placeholder: "APP_USR-xxx ou TEST-xxx",
            required: false,
            maxLength: 100,
            value: "",
          },
          {
            customId: "environment",
            label: "Ambiente (sandbox/production)",
            placeholder: mp.environment ?? "sandbox",
            required: true,
            maxLength: 15,
            value: mp.environment ?? "sandbox",
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "mp_toggle") {
      const mp = state.data.mpConfig ?? {};
      const updated = await this.mercadopagoService.saveConfig(state.data.guildId, {
        ...mp,
        enabled: !mp.enabled,
      });
      return {
        ...state,
        data: { ...state.data, mpConfig: updated, connectionTest: null },
      };
    }

    if (action === "mp_test") {
      const mp = state.data.mpConfig ?? {};
      if (!mp.accessToken) {
        return {
          ...state,
          data: {
            ...state.data,
            connectionTest: { success: false, message: "❌ Nenhum Access Token configurado." },
          },
        };
      }

      const result = await this.mercadopagoService.testConnection(mp.accessToken);
      return { ...state, data: { ...state.data, connectionTest: result } };
    }

    if (action === "mp_environment") {
      const mp = state.data.mpConfig ?? {};
      const newEnv = mp.environment === "sandbox" ? "production" : "sandbox";
      const updated = await this.mercadopagoService.saveConfig(state.data.guildId, {
        ...mp,
        environment: newEnv,
      });
      return {
        ...state,
        data: { ...state.data, mpConfig: updated, connectionTest: null },
      };
    }

    return state;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const action = interaction.customId.split(":")[1];

    if (action === "mp_form_submit") {
      const accessToken = interaction.fields.getTextInputValue("accessToken").trim();
      const publicKey = interaction.fields.getTextInputValue("publicKey").trim() || undefined;
      const environment = interaction.fields.getTextInputValue("environment").trim() as "sandbox" | "production";

      const mp = state.data.mpConfig ?? {};
      const updated = await this.mercadopagoService.saveConfig(state.data.guildId, {
        ...mp,
        accessToken,
        publicKey,
        environment,
        enabled: true,
      });

      state.data.mpConfig = updated;
      state.data.connectionTest = null;
      this.stateManager.set(state.data.fullSessionId, state);

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
    }
  }
}
