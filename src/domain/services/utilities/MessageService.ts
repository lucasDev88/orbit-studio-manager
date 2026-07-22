import {
  ChannelType,
  EmbedBuilder,
  Guild,
  PermissionsBitField,
  TextChannel,
} from "discord.js";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class MessageService {
  canManageMessages(member: any): boolean {
    return member.permissions.has(PermissionsBitField.Flags.ManageMessages);
  }

  async send(channel: TextChannel, content: string): Promise<string> {
    const msg = await channel.send(content);
    Logger.info(`Mensagem enviada em ${channel.id}`, LogCategory.PRODUCTION, "MessageService");
    return msg.id;
  }

  async sendEmbed(channel: TextChannel, embed: EmbedBuilder): Promise<string> {
    const msg = await channel.send({ embeds: [embed] });
    Logger.info(`Embed enviado em ${channel.id}`, LogCategory.PRODUCTION, "MessageService");
    return msg.id;
  }

  async edit(channel: TextChannel, messageId: string, content: string): Promise<void> {
    const message = await channel.messages.fetch(messageId);
    await message.edit(content);
    Logger.info(`Mensagem ${messageId} editada em ${channel.id}`, LogCategory.PRODUCTION, "MessageService");
  }

  async editEmbed(
    channel: TextChannel,
    messageId: string,
    embed: EmbedBuilder,
  ): Promise<void> {
    const message = await channel.messages.fetch(messageId);
    await message.edit({ embeds: [embed] });
    Logger.info(`Embed ${messageId} editado em ${channel.id}`, LogCategory.PRODUCTION, "MessageService");
  }

  async delete(channel: TextChannel, messageId: string): Promise<void> {
    const message = await channel.messages.fetch(messageId);
    await message.delete();
    Logger.info(`Mensagem ${messageId} deletada de ${channel.id}`, LogCategory.PRODUCTION, "MessageService");
  }

  async clone(channel: TextChannel, messageId: string): Promise<string> {
    const original = await channel.messages.fetch(messageId);
    const cloned = await channel.send({
      content: original.content,
      embeds: original.embeds,
    });
    Logger.info(
      `Mensagem ${messageId} clonada para nova mensagem ${cloned.id} em ${channel.id}`,
      LogCategory.PRODUCTION,
      "MessageService",
    );
    return cloned.id;
  }

  async fetchChannels(guild: Guild): Promise<TextChannel[]> {
    const channels = await guild.channels.fetch();
    return [...channels.filter(
      (c): c is TextChannel => c?.type === ChannelType.GuildText,
    ).values()];
  }
}


