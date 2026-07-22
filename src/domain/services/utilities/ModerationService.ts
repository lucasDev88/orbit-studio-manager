import {
  ChannelType,
  Guild,
  GuildChannel,
  PermissionFlagsBits,
  TextChannel,
} from "discord.js";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class ModerationService {
  canManageChannels(member: any): boolean {
    return member.permissions.has(PermissionFlagsBits.ManageChannels);
  }

  canManageMessages(member: any): boolean {
    return member.permissions.has(PermissionFlagsBits.ManageMessages);
  }

  canManageNicknames(member: any): boolean {
    return member.permissions.has(PermissionFlagsBits.ManageNicknames);
  }

  async purge(
    channel: TextChannel,
    amount: number,
    filter?: { userId?: string; before?: string },
  ): Promise<number> {
    const messages = await channel.messages.fetch({ limit: Math.min(amount, 100) });
    let toDelete = messages;

    if (filter?.userId) {
      toDelete = toDelete.filter((m) => m.author.id === filter.userId);
    }

    if (filter?.before) {
      const beforeMsg = await channel.messages.fetch(filter.before).catch(() => null);
      if (beforeMsg) {
        toDelete = toDelete.filter((m) => m.createdTimestamp < beforeMsg.createdTimestamp);
      }
    }

    if (toDelete.size === 0) return 0;

    if (toDelete.size === 1) {
      await toDelete.first()!.delete();
      Logger.info(`1 mensagem deletada em ${channel.id}`, LogCategory.PRODUCTION, "ModerationService");
      return 1;
    }

    const deleted = await channel.bulkDelete(toDelete, true);
    Logger.info(`${deleted.size} mensagens deletadas em ${channel.id}`, LogCategory.PRODUCTION, "ModerationService");
    return deleted.size;
  }

  async setSlowmode(channel: TextChannel, seconds: number): Promise<void> {
    await channel.setRateLimitPerUser(seconds);
    Logger.info(
      `Slowmode definido para ${seconds}s em ${channel.id}`,
      LogCategory.PRODUCTION,
      "ModerationService",
    );
  }

  async lockChannel(channel: GuildChannel): Promise<void> {
    await channel.permissionOverwrites.create(channel.guild.roles.everyone, {
      SendMessages: false,
    });
    Logger.info(`Canal ${channel.id} bloqueado`, LogCategory.PRODUCTION, "ModerationService");
  }

  async unlockChannel(channel: GuildChannel): Promise<void> {
    await channel.permissionOverwrites.create(channel.guild.roles.everyone, {
      SendMessages: null,
    });
    Logger.info(`Canal ${channel.id} desbloqueado`, LogCategory.PRODUCTION, "ModerationService");
  }

  async clearReactions(channel: TextChannel, messageId: string): Promise<void> {
    const message = await channel.messages.fetch(messageId);
    await message.reactions.removeAll();
    Logger.info(
      `Reações removidas da mensagem ${messageId} em ${channel.id}`,
      LogCategory.PRODUCTION,
      "ModerationService",
    );
  }

  async setNickname(guild: Guild, targetId: string, nickname: string | null): Promise<void> {
    const member = await guild.members.fetch(targetId).catch(() => null);
    if (!member) throw new Error("Membro não encontrado.");
    await member.setNickname(nickname);
    Logger.info(
      `Apelido de ${targetId} alterado para "${nickname ?? "nenhum"}" em ${guild.id}`,
      LogCategory.PRODUCTION,
      "ModerationService",
    );
  }

  isTextChannel(channel: any): channel is TextChannel {
    return channel?.type === ChannelType.GuildText;
  }
}
