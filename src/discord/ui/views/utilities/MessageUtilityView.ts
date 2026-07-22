import {
  ButtonStyle,
  Client,
  MessageComponentInteraction,
  MessageFlags,
  ModalSubmitInteraction,
  TextChannel,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { MessageService } from "../../../../domain/services/utilities/MessageService";

export class MessageUtilityView extends BaseView {
  public readonly name = "util_messages";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly messageService: MessageService,
    private readonly client: Client,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    if (state.data.channels) return state;
    try {
      const guild = await this.client.guilds.fetch(state.data.guildId);
      const channels = await this.messageService.fetchChannels(guild);
      return { ...state, data: { ...state.data, channels } };
    } catch {
      return state;
    }
  }

  public render(state: ViewState): ViewRenderResult {
    const sid = state.data.sessionId;
    const { channels, selectedChannel, error, lastAction, previewContent } = state.data;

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

    const embed = this.factory.embed({
      title: "💬 Utilitário de Mensagens",
      description: [
        lastAction ? lastAction : "Gerencie mensagens no servidor.",
        "",
        "Selecione um canal abaixo.",
      ].join("\n"),
      footer: lastAction ? undefined : "Mensagens · Orbit Studio",
    });

    const rows = [];

    if (channels?.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:msg_channel:${sid}`,
            placeholder: state.data.selectedChannel
              ? `Canal: #${channels.find((c: TextChannel) => c.id === state.data.selectedChannel)?.name ?? state.data.selectedChannel}`
              : "Selecionar canal",
            options: (channels as TextChannel[]).slice(0, 25).map((c) => ({
              label: `#${c.name}`,
              value: c.id,
            })),
          }),
        ),
      );
    }

    const actions = [
      this.factory.button({
        customId: `orbit:msg_send:${sid}`,
        label: "Enviar Mensagem",
        emoji: "📝",
        style: ButtonStyle.Primary,
        disabled: !selectedChannel,
      }),
      this.factory.button({
        customId: `orbit:msg_send_embed:${sid}`,
        label: "Enviar Embed",
        emoji: "🎨",
        style: ButtonStyle.Primary,
        disabled: !selectedChannel,
      }),
    ];

    if (state.data.targetMessageId) {
      actions.push(
        this.factory.button({
          customId: `orbit:msg_edit:${sid}`,
          label: "Editar",
          emoji: "✏️",
          style: ButtonStyle.Primary,
        }),
        this.factory.button({
          customId: `orbit:msg_delete:${sid}`,
          label: "Deletar",
          emoji: "🗑️",
          style: ButtonStyle.Danger,
        }),
        this.factory.button({
          customId: `orbit:msg_clone:${sid}`,
          label: "Clonar",
          emoji: "📋",
          style: ButtonStyle.Secondary,
        }),
      );
    }

    rows.push(this.factory.row(...actions));

    const msgRow = [
      this.factory.button({
        customId: `orbit:msg_set_target:${sid}`,
        label: state.data.targetMessageId ? "Alterar ID Alvo" : "Definir ID da Mensagem",
        emoji: "🎯",
        style: ButtonStyle.Secondary,
        disabled: !selectedChannel,
      }),
    ];

    if (previewContent) {
      msgRow.push(
        this.factory.button({
          customId: `orbit:msg_preview:${sid}`,
          label: "Visualizar",
          emoji: "👁️",
          style: ButtonStyle.Secondary,
        }),
      );
    }

    rows.push(this.factory.row(...msgRow));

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

    if (action === "msg_channel") {
      const channelId = (interaction as any).values[0];
      return { ...state, data: { ...state.data, selectedChannel: channelId, targetMessageId: null, error: null } };
    }

    if (action === "msg_set_target") {
      const modal = this.factory.modal({
        customId: `orbit:msg_set_target_submit:${state.data.sessionId}`,
        title: "ID da Mensagem",
        fields: [
          {
            customId: "messageId",
            label: "ID da mensagem alvo",
            placeholder: "Ex: 123456789012345678",
            required: true,
            maxLength: 20,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "msg_send") {
      const modal = this.factory.modal({
        customId: `orbit:msg_send_submit:${state.data.sessionId}`,
        title: "Enviar Mensagem",
        fields: [
          {
            customId: "content",
            label: "Conteúdo",
            placeholder: "Digite a mensagem...",
            required: true,
            maxLength: 2000,
            style: 2,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "msg_send_embed") {
      const modal = this.factory.modal({
        customId: `orbit:msg_send_embed_submit:${state.data.sessionId}`,
        title: "Enviar Embed",
        fields: [
          { customId: "title", label: "Título", required: false, maxLength: 256 },
          { customId: "description", label: "Descrição", required: false, maxLength: 2000, style: 2 },
          { customId: "color", label: "Cor (hex)", placeholder: "#8b5cf6", required: false, maxLength: 7 },
          { customId: "footer", label: "Rodapé (opcional)", required: false, maxLength: 256 },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "msg_edit") {
      if (!state.data.targetMessageId) return state;
      const modal = this.factory.modal({
        customId: `orbit:msg_edit_submit:${state.data.sessionId}`,
        title: "Editar Mensagem",
        fields: [
          {
            customId: "content",
            label: "Novo conteúdo",
            placeholder: "Digite o novo texto...",
            required: true,
            maxLength: 2000,
            style: 2,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "msg_delete") {
      if (!state.data.targetMessageId) return state;
      const channel = interaction.guild?.channels.cache.get(state.data.selectedChannel) as TextChannel;
      if (!channel) return { ...state, data: { ...state.data, error: "Canal não encontrado." } };

      try {
        await this.messageService.delete(channel, state.data.targetMessageId);
        return {
          ...state,
          data: {
            ...state.data,
            targetMessageId: null,
            error: null,
            lastAction: `✅ Mensagem deletada com sucesso.`,
          },
        };
      } catch (err: any) {
        return { ...state, data: { ...state.data, error: err.message } };
      }
    }

    if (action === "msg_clone") {
      if (!state.data.targetMessageId) return state;
      const channel = interaction.guild?.channels.cache.get(state.data.selectedChannel) as TextChannel;
      if (!channel) return { ...state, data: { ...state.data, error: "Canal não encontrado." } };

      try {
        const newId = await this.messageService.clone(channel, state.data.targetMessageId);
        return {
          ...state,
          data: {
            ...state.data,
            lastAction: `✅ Mensagem clonada. Nova ID: \`${newId}\``,
            error: null,
          },
        };
      } catch (err: any) {
        return { ...state, data: { ...state.data, error: err.message } };
      }
    }

    if (action === "msg_preview") {
      const { previewContent, previewEmbed } = state.data;
      if (!previewContent && !previewEmbed) return state;
      try {
        await interaction.reply({
          content: previewContent || undefined,
          embeds: previewEmbed ? [previewEmbed] : undefined,
          flags: MessageFlags.Ephemeral,
        });
      } catch {}
      return null;
    }

    return state;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const action = interaction.customId.split(":")[1];
    const channel = interaction.guild?.channels.cache.get(state.data.selectedChannel) as TextChannel;

    if (action === "msg_set_target_submit") {
      state.data.targetMessageId = interaction.fields.getTextInputValue("messageId");
      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
      return;
    }

    if (action === "msg_send_submit" && channel) {
      const content = interaction.fields.getTextInputValue("content");
      try {
        const msgId = await this.messageService.send(channel, content);
        state.data.error = null;
        state.data.lastAction = `✅ Mensagem enviada! ID: \`${msgId}\``;
      } catch (err: any) {
        state.data.error = err.message;
      }
      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
      return;
    }

    if (action === "msg_send_embed_submit" && channel) {
      const title = interaction.fields.getTextInputValue("title") || undefined;
      const description = interaction.fields.getTextInputValue("description") || undefined;
      const colorText = interaction.fields.getTextInputValue("color") || "#8b5cf6";
      const footer = interaction.fields.getTextInputValue("footer") || undefined;

      const color = parseInt(colorText.replace("#", ""), 16);
      const embed = this.factory.embed({
        title,
        description,
        color: isNaN(color) ? 0x8b5cf6 : color,
        footer,
      });

      try {
        const msgId = await this.messageService.sendEmbed(channel, embed);
        state.data.error = null;
        state.data.lastAction = `✅ Embed enviado! ID: \`${msgId}\``;
      } catch (err: any) {
        state.data.error = err.message;
      }
      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
      return;
    }

    if (action === "msg_edit_submit" && channel && state.data.targetMessageId) {
      const content = interaction.fields.getTextInputValue("content");
      try {
        await this.messageService.edit(channel, state.data.targetMessageId, content);
        state.data.error = null;
        state.data.lastAction = `✅ Mensagem \`${state.data.targetMessageId}\` editada.`;
      } catch (err: any) {
        state.data.error = err.message;
      }
      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
      return;
    }
  }
}
