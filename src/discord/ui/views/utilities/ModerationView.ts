import {
  ButtonStyle,
  ChannelType,
  MessageComponentInteraction,
  ModalSubmitInteraction,
  TextChannel,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { ModerationService } from "../../../../domain/services/utilities/ModerationService";
import {
  buildConfirmEmbed,
  buildConfirmButtons,
  clearConfirmState,
  createConfirmState,
  hasPendingConfirmation,
  isConfirmAction,
} from "../../../components/ConfirmComponent";

export class ModerationView extends BaseView {
  public readonly name = "util_moderation";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly moderationService: ModerationService,
  ) {
    super(factory);
  }

  public render(state: ViewState): ViewRenderResult {
    const sid = state.data.sessionId;
    const { error, pendingConfirmation, lastAction } = state.data;

    if (error) {
      return {
        embeds: [
          this.factory.embed({
            title: "❌ Erro",
            description: error,
            color: 0xff4444,
          }),
        ],
        components: [
          this.factory.row(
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

    if (hasPendingConfirmation(state.data)) {
      return {
        embeds: [buildConfirmEmbed(this.factory, pendingConfirmation)],
        components: [buildConfirmButtons(this.factory, sid)],
      };
    }

    const embed = this.factory.embed({
      title: "🛠 Moderação",
      description: [
        lastAction ? `✅ ${lastAction}` : "Ferramentas de moderação do servidor.",
        "",
        "Selecione uma ação abaixo.",
        "",
        "**Atenção:** Ações destrutivas exigem confirmação.",
      ].join("\n"),
      footer: "Moderação · Orbit Studio",
    });

    const actions = [
      this.factory.button({
        customId: `orbit:mod_purge:${sid}`,
        label: "Limpar Mensagens",
        emoji: "🧹",
        style: ButtonStyle.Danger,
      }),
      this.factory.button({
        customId: `orbit:mod_slowmode:${sid}`,
        label: "Modo Lento",
        emoji: "🐢",
        style: ButtonStyle.Primary,
      }),
      this.factory.button({
        customId: `orbit:mod_lock:${sid}`,
        label: "Bloquear Canal",
        emoji: "🔒",
        style: ButtonStyle.Danger,
      }),
      this.factory.button({
        customId: `orbit:mod_unlock:${sid}`,
        label: "Destrancar Canal",
        emoji: "🔓",
        style: ButtonStyle.Success,
      }),
      this.factory.button({
        customId: `orbit:mod_clear_reactions:${sid}`,
        label: "Limpar Reações",
        emoji: "🔄",
        style: ButtonStyle.Primary,
      }),
      this.factory.button({
        customId: `orbit:mod_nickname:${sid}`,
        label: "Gerenciar Apelido",
        emoji: "✏️",
        style: ButtonStyle.Primary,
      }),
    ];

    const rows = [this.factory.row(...actions.slice(0, 3)), this.factory.row(...actions.slice(3))];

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
    const channel = interaction.channel;

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (isConfirmAction(action)) {
      if (action === "confirm_no") return clearConfirmState(state);
      const conf = state.data.pendingConfirmation;
      if (!conf) return state;
      const cleaned = clearConfirmState(state);

      try {
        switch (conf.action) {
          case "purge": {
            const c = interaction.channel as TextChannel;
            if (!this.moderationService.isTextChannel(c)) throw new Error("Canal de texto inválido.");
            const count = await this.moderationService.purge(c, conf.amount);
            return {
              ...cleaned,
              data: { ...cleaned.data, lastAction: `${count} mensagens removidas.`, error: null },
            };
          }
          case "lock": {
            if (!channel || !("permissionOverwrites" in channel)) throw new Error("Canal inválido.");
            await this.moderationService.lockChannel(channel as any);
            return {
              ...cleaned,
              data: { ...cleaned.data, lastAction: "Canal bloqueado com sucesso.", error: null },
            };
          }
          case "unlock": {
            if (!channel || !("permissionOverwrites" in channel)) throw new Error("Canal inválido.");
            await this.moderationService.unlockChannel(channel as any);
            return {
              ...cleaned,
              data: { ...cleaned.data, lastAction: "Canal destrancado com sucesso.", error: null },
            };
          }
        }
      } catch (err: any) {
        return { ...cleaned, data: { ...cleaned.data, error: err.message } };
      }
      return cleaned;
    }

    if (action === "mod_purge") {
      const modal = this.factory.modal({
        customId: `orbit:mod_purge_submit:${state.data.sessionId}`,
        title: "Limpar Mensagens",
        fields: [
          {
            customId: "amount",
            label: "Quantidade (máx: 100)",
            placeholder: "Ex: 20",
            required: true,
            maxLength: 3,
          },
          {
            customId: "reason",
            label: "Motivo (opcional)",
            placeholder: "Limpeza do chat",
            required: false,
            maxLength: 200,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "mod_slowmode") {
      const modal = this.factory.modal({
        customId: `orbit:mod_slowmode_submit:${state.data.sessionId}`,
        title: "Modo Lento",
        fields: [
          {
            customId: "seconds",
            label: "Segundos entre mensagens (0 para desativar)",
            placeholder: "Ex: 5",
            required: true,
            maxLength: 3,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "mod_lock") {
      return createConfirmState(state, {
        title: "Bloquear Canal",
        description: `Tem certeza que deseja bloquear o canal **#${(channel as any)?.name ?? "atual"}**?`,
        warning: "Membros não poderão enviar mensagens neste canal.",
        confirmLabel: "Bloquear",
      });
    }

    if (action === "mod_unlock") {
      return createConfirmState(state, {
        title: "Destrancar Canal",
        description: `Tem certeza que deseja destrancar o canal **#${(channel as any)?.name ?? "atual"}**?`,
        confirmLabel: "Destrancar",
      });
    }

    if (action === "mod_clear_reactions") {
      const modal = this.factory.modal({
        customId: `orbit:mod_clear_reactions_submit:${state.data.sessionId}`,
        title: "Limpar Reações",
        fields: [
          {
            customId: "messageId",
            label: "ID da mensagem",
            placeholder: "Ex: 123456789012345678",
            required: true,
            maxLength: 20,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "mod_nickname") {
      const modal = this.factory.modal({
        customId: `orbit:mod_nickname_submit:${state.data.sessionId}`,
        title: "Gerenciar Apelido",
        fields: [
          {
            customId: "userId",
            label: "ID do usuário",
            placeholder: "Ex: 123456789012345678",
            required: true,
            maxLength: 20,
          },
          {
            customId: "nickname",
            label: "Novo apelido (vazio para remover)",
            placeholder: "Digite o apelido...",
            required: false,
            maxLength: 32,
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
    const action = interaction.customId.split(":")[1];

    if (action === "mod_purge_submit") {
      const amountText = interaction.fields.getTextInputValue("amount");
      const amount = parseInt(amountText, 10);
      const channel = interaction.channel as TextChannel;

      if (isNaN(amount) || amount < 1 || amount > 100) {
        state.data.error = "Quantidade inválida. Use 1-100.";
        const render = this.render(state);
        await interaction.deferUpdate();
        await interaction.editReply({ embeds: render.embeds, components: render.components });
        return;
      }

      try {
        if (!this.moderationService.isTextChannel(channel)) throw new Error("Canal de texto inválido.");
        const count = await this.moderationService.purge(channel, amount);
        state.data.error = null;
        state.data.lastAction = `${count} mensagens removidas.`;
      } catch (err: any) {
        state.data.error = `Erro ao limpar mensagens: ${err.message}`;
      }

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
    }

    if (action === "mod_slowmode_submit") {
      const secondsText = interaction.fields.getTextInputValue("seconds");
      const seconds = parseInt(secondsText, 10);
      const channel = interaction.channel as TextChannel;

      if (isNaN(seconds) || seconds < 0 || seconds > 21600) {
        state.data.error = "Valor inválido. Use 0-21600 segundos.";
        const render = this.render(state);
        await interaction.deferUpdate();
        await interaction.editReply({ embeds: render.embeds, components: render.components });
        return;
      }

      try {
        await this.moderationService.setSlowmode(channel, seconds);
        state.data.error = null;
        state.data.lastAction = seconds === 0
          ? "Modo lento desativado."
          : `Modo lento definido para ${seconds}s.`;
      } catch (err: any) {
        state.data.error = err.message;
      }

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
    }

    if (action === "mod_clear_reactions_submit") {
      const messageId = interaction.fields.getTextInputValue("messageId");
      const channel = interaction.channel as TextChannel;

      try {
        await this.moderationService.clearReactions(channel, messageId);
        state.data.error = null;
        state.data.lastAction = "Reações removidas.";
      } catch (err: any) {
        state.data.error = err.message;
      }

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
    }

    if (action === "mod_nickname_submit") {
      const userId = interaction.fields.getTextInputValue("userId");
      const nickname = interaction.fields.getTextInputValue("nickname") || null;

      try {
        await this.moderationService.setNickname(interaction.guild!, userId, nickname);
        state.data.error = null;
        state.data.lastAction = nickname
          ? `Apelido de <@${userId}> alterado para **${nickname}**.`
          : `Apelido de <@${userId}> removido.`;
      } catch (err: any) {
        state.data.error = err.message;
      }

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
    }
  }
}
