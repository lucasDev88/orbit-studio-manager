import { ButtonStyle, Client, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { UtilityService } from "../../../../domain/services/utilities/UtilityService";

export class ServerInfoView extends BaseView {
  public readonly name = "util_server";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly utilityService: UtilityService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const guild = state.data.guild;
    if (!guild) return state;

    const [serverInfo, boostInfo, channelStats, memberStats, inviteStats] = await Promise.all([
      this.utilityService.getServerInfo(guild),
      this.utilityService.getBoostInfo(guild),
      this.utilityService.getChannelStats(guild),
      Promise.resolve(this.utilityService.getMemberStats(guild)),
      this.utilityService.getInviteStats(guild),
    ]);

    return {
      ...state,
      data: {
        ...state.data,
        serverInfo,
        boostInfo,
        channelStats,
        memberStats,
        inviteStats,
      },
    };
  }

  public render(state: ViewState): ViewRenderResult {
    const sid = state.data.sessionId;
    const { serverInfo, boostInfo, channelStats, memberStats, inviteStats, botDiagnostics, error } = state.data;
    const viewMode = state.data.viewMode ?? "server";

    if (error) {
      return {
        embeds: [
          this.factory.embed({
            title: "❌ Erro",
            description: error,
            color: 0xff4444,
          }),
        ],
        components: [this.factory.row(
          this.factory.button({
            customId: `orbit:back:${sid}`,
            label: "Voltar",
            emoji: "◀️",
            style: ButtonStyle.Secondary,
          }),
        )],
      };
    }

    const embeds = [];
    const rows = [];

    const navButtons = [
      this.factory.button({
        customId: `orbit:server_view:${sid}:server`,
        label: "Servidor",
        emoji: "📝",
        style: viewMode === "server" ? ButtonStyle.Primary : ButtonStyle.Secondary,
      }),
      this.factory.button({
        customId: `orbit:server_view:${sid}:boost`,
        label: "Boosts",
        emoji: "🚀",
        style: viewMode === "boost" ? ButtonStyle.Primary : ButtonStyle.Secondary,
      }),
      this.factory.button({
        customId: `orbit:server_view:${sid}:channels`,
        label: "Canais",
        emoji: "📊",
        style: viewMode === "channels" ? ButtonStyle.Primary : ButtonStyle.Secondary,
      }),
      this.factory.button({
        customId: `orbit:server_view:${sid}:members`,
        label: "Membros",
        emoji: "👥",
        style: viewMode === "members" ? ButtonStyle.Primary : ButtonStyle.Secondary,
      }),
    ];

    rows.push(this.factory.row(...navButtons));

    if (viewMode === "server" && serverInfo) {
      embeds.push(
        this.factory.embed({
          title: `📝 ${serverInfo.name}`,
          description: [
            `**ID:** \`${serverInfo.id}\``,
            `**Dono:** <@${serverInfo.ownerId}> (\`${serverInfo.ownerTag}\`)`,
            `**Criado em:** ${new Date(serverInfo.createdAt).toLocaleDateString("pt-BR")}`,
            `**Membros:** ${serverInfo.memberCount}`,
            `**Canais:** ${serverInfo.channels.total} (${serverInfo.channels.text}T / ${serverInfo.channels.voice}V)`,
            `**Cargos:** ${serverInfo.roles}`,
            `**Emojis:** ${serverInfo.emojis.static} estáticos / ${serverInfo.emojis.animated} animados`,
            `** figurinhas:** ${serverInfo.stickers}`,
            `**Convites:** ${serverInfo.invites}`,
            `**Verificação:** ${serverInfo.verificationLevel}`,
          ].join("\n"),
          footer: `Orbit Studio · ${serverInfo.name}`,
        }),
      );
    }

    if (viewMode === "boost" && boostInfo) {
      embeds.push(
        this.factory.embed({
          title: "🚀 Informações de Boost",
          description: [
            `**Nível:** ${boostInfo.level}`,
            `**Boosts:** ${boostInfo.count}`,
            "",
            "**Boosters:**",
            boostInfo.boosters.length === 0
              ? "Nenhum booster."
              : boostInfo.boosters
                  .slice(0, 20)
                  .map(
                    (b: { id: string; tag: string; since: string }) =>
                      `<@${b.id}> — desde ${new Date(b.since).toLocaleDateString("pt-BR")}`,
                  )
                  .join("\n"),
          ].join("\n"),
        }),
      );
    }

    if (viewMode === "channels" && channelStats) {
      embeds.push(
        this.factory.embed({
          title: "📊 Estatísticas de Canais",
          description: [
            `**Texto:** ${channelStats.text}`,
            `**Voz:** ${channelStats.voice}`,
            `**Fórum:** ${channelStats.forum}`,
            `**Anúncio:** ${channelStats.announcement}`,
            `**Palco:** ${channelStats.stage}`,
            `**Categorias:** ${channelStats.category}`,
            `**Total:** ${channelStats.total}`,
          ].join("\n"),
        }),
      );
    }

    if (viewMode === "members" && memberStats) {
      embeds.push(
        this.factory.embed({
          title: "👥 Estatísticas de Membros",
          description: [
            `**Total:** ${memberStats.total}`,
            `**Humanos:** ${memberStats.humans}`,
            `**Bots:** ${memberStats.bots}`,
            `**Online:** ${memberStats.online}`,
            `**Offline:** ${memberStats.offline}`,
          ].join("\n"),
        }),
      );
    }

    if (botDiagnostics) {
      embeds.push(
        this.factory.embed({
          title: "🤖 Diagnóstico do Bot",
          description: [
            `**Ping:** ${botDiagnostics.ping}ms`,
            `**Uptime:** ${botDiagnostics.uptime}`,
            `**Servidores:** ${botDiagnostics.guildCount}`,
            `**Usuários na cache:** ${botDiagnostics.userCount}`,
            `**Memória:** ${botDiagnostics.memoryUsage}`,
            `**Node.js:** ${botDiagnostics.nodeVersion}`,
            `**Discord.js:** ${botDiagnostics.discordJsVersion}`,
          ].join("\n"),
          color: 0x2ecc71,
        }),
      );
    }

    const bottomRow = [
      this.factory.button({
        customId: `orbit:server_refresh:${sid}`,
        label: "Atualizar",
        emoji: "🔄",
        style: ButtonStyle.Primary,
      }),
      this.factory.button({
        customId: `orbit:server_diag:${sid}`,
        label: "Diagnóstico",
        emoji: "🤖",
        style: ButtonStyle.Secondary,
      }),
      this.factory.button({
        customId: `orbit:back:${sid}`,
        label: "Voltar",
        emoji: "◀️",
        style: ButtonStyle.Secondary,
      }),
    ];

    rows.push(this.factory.row(...bottomRow));

    return { embeds, components: rows };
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

    if (action === "server_view") {
      const mode = parts[3];
      return { ...state, data: { ...state.data, viewMode: mode } };
    }

    if (action === "server_diag") {
      const client = interaction.client as Client;
      const botDiagnostics = this.utilityService.getBotDiagnostics(client);
      return { ...state, data: { ...state.data, botDiagnostics } };
    }

    if (action === "server_refresh") {
      try {
        const guild = interaction.guild;
        if (!guild) throw new Error("Servidor não encontrado.");

        const guildFresh = await guild.fetch();
        const [serverInfo, boostInfo, channelStats, memberStats, inviteStats] = await Promise.all([
          this.utilityService.getServerInfo(guildFresh),
          this.utilityService.getBoostInfo(guildFresh),
          this.utilityService.getChannelStats(guildFresh),
          Promise.resolve(this.utilityService.getMemberStats(guildFresh)),
          this.utilityService.getInviteStats(guildFresh),
        ]);

        return {
          ...state,
          data: {
            ...state.data,
            serverInfo,
            boostInfo,
            channelStats,
            memberStats,
            inviteStats,
            error: null,
          },
        };
      } catch (err: any) {
        return { ...state, data: { ...state.data, error: err.message } };
      }
    }

    return state;
  }
}
