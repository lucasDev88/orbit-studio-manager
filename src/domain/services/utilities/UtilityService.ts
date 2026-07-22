import {
  ChannelType,
  Client,
  Guild,
  version as djsVersion,
} from "discord.js";

export interface ServerInfoResult {
  name: string;
  id: string;
  ownerId: string;
  ownerTag: string;
  createdAt: string;
  memberCount: number;
  boostCount: number;
  boostLevel: string;
  boosters: { id: string; tag: string }[];
  channels: { text: number; voice: number; categories: number; total: number };
  roles: number;
  emojis: { static: number; animated: number };
  stickers: number;
  invites: number;
  verificationLevel: string;
}

export interface BotDiagnosticsResult {
  ping: number;
  uptime: string;
  guildCount: number;
  userCount: number;
  memoryUsage: string;
  nodeVersion: string;
  discordJsVersion: string;
}

export class UtilityService {
  async getServerInfo(guild: Guild): Promise<ServerInfoResult> {
    const owner = await guild.fetchOwner();
    const channels = guild.channels.cache;
    const boosts = guild.premiumSubscriptionCount ?? 0;
    const boostLevels = ["Nenhum", "Nível 1", "Nível 2", "Nível 3"];
    const boosters = guild.members.cache.filter((m) => m.premiumSince);

    const invitesCol = await guild.invites.fetch().catch(() => null);
    const invites = invitesCol ? [...invitesCol.values()] : [];

    return {
      name: guild.name,
      id: guild.id,
      ownerId: owner.id,
      ownerTag: owner.user.tag,
      createdAt: guild.createdAt.toISOString(),
      memberCount: guild.memberCount,
      boostCount: boosts,
      boostLevel: boostLevels[guild.premiumTier] ?? "Nenhum",
      boosters: boosters.map((m) => ({ id: m.id, tag: m.user.tag })),
      channels: {
        text: channels.filter((c) => c.type === ChannelType.GuildText).size,
        voice: channels.filter((c) => c.type === ChannelType.GuildVoice).size,
        categories: channels.filter((c) => c.type === ChannelType.GuildCategory).size,
        total: channels.size,
      },
      roles: guild.roles.cache.filter((r) => r.name !== "@everyone").size,
      emojis: {
        static: guild.emojis.cache.filter((e) => !e.animated).size,
        animated: guild.emojis.cache.filter((e) => e.animated).size,
      },
      stickers: guild.stickers.cache.size,
      invites: invites.length,
      verificationLevel: ["Nenhum", "Baixo", "Médio", "Alto", "Muito Alto"][guild.verificationLevel] ?? "Desconhecido",
    };
  }

  async getBoostInfo(guild: Guild): Promise<{
    level: string;
    count: number;
    boosters: { id: string; tag: string; since: string }[];
  }> {
    const levels = ["Nenhum", "Nível 1", "Nível 2", "Nível 3"];
    const boosters = guild.members.cache
      .filter((m) => m.premiumSince)
      .map((m) => ({
        id: m.id,
        tag: m.user.tag,
        since: m.premiumSince!.toISOString(),
      }));

    return {
      level: levels[guild.premiumTier] ?? "Nenhum",
      count: guild.premiumSubscriptionCount ?? 0,
      boosters,
    };
  }

  async getChannelStats(guild: Guild): Promise<{
    text: number;
    voice: number;
    forum: number;
    announcement: number;
    stage: number;
    category: number;
    total: number;
  }> {
    const channels = guild.channels.cache;
    return {
      text: channels.filter((c) => c.type === ChannelType.GuildText).size,
      voice: channels.filter((c) => c.type === ChannelType.GuildVoice).size,
      forum: channels.filter((c) => c.type === ChannelType.GuildForum).size,
      announcement: channels.filter((c) => c.type === ChannelType.GuildAnnouncement).size,
      stage: channels.filter((c) => c.type === ChannelType.GuildStageVoice).size,
      category: channels.filter((c) => c.type === ChannelType.GuildCategory).size,
      total: channels.size,
    };
  }

  getMemberStats(guild: Guild): {
    total: number;
    humans: number;
    bots: number;
    online: number;
    offline: number;
  } {
    const members = guild.members.cache;
    return {
      total: guild.memberCount,
      humans: members.filter((m) => !m.user.bot).size,
      bots: members.filter((m) => m.user.bot).size,
      online: members.filter((m) => m.presence?.status === "online").size,
      offline: members.filter((m) => !m.presence || m.presence.status === "offline").size,
    };
  }

  async getInviteStats(guild: Guild): Promise<{
    total: number;
    created: number;
    expires: number;
    maxUses: number;
  }> {
    const invitesCol = await guild.invites.fetch().catch(() => null);
    const invites = invitesCol ? [...invitesCol.values()] : [];
    return {
      total: invites.length,
      created: invites.filter((i) => i.createdTimestamp).length,
      expires: invites.filter((i) => i.maxAge !== 0).length,
      maxUses: invites.filter((i) => i.maxUses !== 0).length,
    };
  }

  getBotDiagnostics(client: Client): BotDiagnosticsResult {
    const memory = process.memoryUsage();
    return {
      ping: client.ws.ping,
      uptime: this.formatUptime(process.uptime()),
      guildCount: client.guilds.cache.size,
      userCount: client.users.cache.size,
      memoryUsage: `${(memory.heapUsed / 1024 / 1024).toFixed(1)} MB`,
      nodeVersion: process.version,
      discordJsVersion: djsVersion,
    };
  }

  private formatUptime(seconds: number): string {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const parts: string[] = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0) parts.push(`${h}h`);
    if (m > 0) parts.push(`${m}m`);
    parts.push(`${Math.floor(seconds % 60)}s`);
    return parts.join(" ");
  }
}
