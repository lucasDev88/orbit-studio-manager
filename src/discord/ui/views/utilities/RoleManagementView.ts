import {
  ButtonStyle,
  MessageComponentInteraction,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";

export class RoleManagementView extends BaseView {
  public readonly name = "util_roles";

  constructor(
    factory: any,
    private readonly router: Router,
  ) {
    super(factory);
  }

  public render(state: ViewState): ViewRenderResult {
    const sid = state.data.sessionId;
    const { error, lastAction, selectedMemberId, selectedRoleId, roles, guildName } = state.data;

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
      title: "🎭 Gerenciar Cargos",
      description: [
        lastAction ?? `Gerencie os cargos de ${guildName ?? "do servidor"}.`,
        "",
        selectedMemberId
          ? `**Membro alvo:** <@${selectedMemberId}>`
          : "Use o botão abaixo para selecionar um membro.",
        "",
        !selectedRoleId
          ? "Use o menu para selecionar um cargo."
          : selectedRoleId
            ? `**Cargo alvo:** <@&${selectedRoleId}>`
            : "",
      ]
        .filter(Boolean)
        .join("\n"),
      footer: "Cargos · Orbit Studio",
    });

    const rows = [];

    if (roles?.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:role_select:${sid}`,
            placeholder: selectedRoleId
              ? `Cargo: ${roles.find((r: any) => r.id === selectedRoleId)?.name ?? selectedRoleId}`
              : "Selecionar cargo",
            options: (roles as any[]).slice(0, 25).map((r) => ({
              label: r.name,
              value: r.id,
              emoji: r.color ? undefined : "🎭",
            })),
          }),
        ),
      );
    }

    const actionButtons = [
      this.factory.button({
        customId: `orbit:role_set_member:${sid}`,
        label: selectedMemberId ? "Alterar Membro" : "Definir Membro",
        emoji: "👤",
        style: ButtonStyle.Primary,
      }),
    ];

    if (selectedMemberId && selectedRoleId) {
      actionButtons.push(
        this.factory.button({
          customId: `orbit:role_add:${sid}`,
          label: "Adicionar Cargo",
          emoji: "➕",
          style: ButtonStyle.Success,
        }),
        this.factory.button({
          customId: `orbit:role_remove:${sid}`,
          label: "Remover Cargo",
          emoji: "➖",
          style: ButtonStyle.Danger,
        }),
        this.factory.button({
          customId: `orbit:role_toggle:${sid}`,
          label: "Alternar",
          emoji: "🔄",
          style: ButtonStyle.Secondary,
        }),
      );
    }

    rows.push(this.factory.row(...actionButtons));

    if (roles?.length === 0) {
      rows.push(
        this.factory.row(
          this.factory.button({
            customId: `orbit:role_refresh:${sid}`,
            label: "Carregar Cargos",
            emoji: "🔄",
            style: ButtonStyle.Primary,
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

    if (action === "role_set_member") {
      const modal = this.factory.modal({
        customId: `orbit:role_member_submit:${state.data.sessionId}`,
        title: "ID do Membro",
        fields: [
          {
            customId: "memberId",
            label: "ID do usuário",
            placeholder: "Ex: 123456789012345678",
            required: true,
            maxLength: 20,
          },
        ],
      });
      await interaction.showModal(modal);
      return null;
    }

    if (action === "role_select") {
      const roleId = (interaction as any).values[0];
      return { ...state, data: { ...state.data, selectedRoleId: roleId } };
    }

    if (action === "role_refresh") {
      const guild = interaction.guild;
      if (!guild) return state;
      const roles = guild.roles.cache
        .filter((r) => r.name !== "@everyone")
        .sort((a, b) => b.position - a.position)
        .map((r) => ({ id: r.id, name: r.name, color: r.color, position: r.position }));
      return {
        ...state,
        data: { ...state.data, roles, guildName: guild.name },
      };
    }

    const { selectedMemberId, selectedRoleId } = state.data;
    if (!selectedMemberId || !selectedRoleId) return state;

    const guild = interaction.guild;
    if (!guild) return state;

    try {
      const member = await guild.members.fetch(selectedMemberId).catch(() => null);
      if (!member) throw new Error("Membro não encontrado.");

      const role = guild.roles.cache.get(selectedRoleId);
      if (!role) throw new Error("Cargo não encontrado.");
      if (role.name === "@everyone") throw new Error("Não é possível gerenciar o cargo @everyone.");

      if (action === "role_add") {
        if (member.roles.cache.has(selectedRoleId)) throw new Error("Membro já possui este cargo.");
        await member.roles.add(role, "Adicionado via Orbit Utilities");
        return {
          ...state,
          data: {
            ...state.data,
            lastAction: `✅ Cargo **${role.name}** adicionado a <@${selectedMemberId}>.`,
            error: null,
          },
        };
      }

      if (action === "role_remove") {
        if (!member.roles.cache.has(selectedRoleId)) throw new Error("Membro não possui este cargo.");
        await member.roles.remove(role, "Removido via Orbit Utilities");
        return {
          ...state,
          data: {
            ...state.data,
            lastAction: `✅ Cargo **${role.name}** removido de <@${selectedMemberId}>.`,
            error: null,
          },
        };
      }

      if (action === "role_toggle") {
        if (member.roles.cache.has(selectedRoleId)) {
          await member.roles.remove(role, "Alternado via Orbit Utilities");
        } else {
          await member.roles.add(role, "Alternado via Orbit Utilities");
        }
        return {
          ...state,
          data: {
            ...state.data,
            lastAction: `✅ Cargo **${role.name}** alternado para <@${selectedMemberId}>.`,
            error: null,
          },
        };
      }
    } catch (err: any) {
      return { ...state, data: { ...state.data, error: err.message } };
    }

    return state;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const action = interaction.customId.split(":")[1];

    if (action === "role_member_submit") {
      const memberId = interaction.fields.getTextInputValue("memberId");
      const guild = interaction.guild;

      if (!guild) {
        state.data.error = "Servidor não encontrado.";
        const render = this.render(state);
        await interaction.deferUpdate();
        await interaction.editReply({ embeds: render.embeds, components: render.components });
        return;
      }

      try {
        await guild.members.fetch(memberId);
        state.data.selectedMemberId = memberId;
        state.data.error = null;
      } catch {
        state.data.error = `Membro \`${memberId}\` não encontrado.`;
      }

      const render = this.render(state);
      await interaction.deferUpdate();
      await interaction.editReply({ embeds: render.embeds, components: render.components });
    }
  }
}
