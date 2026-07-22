import {
  Guild,
  PermissionsBitField,
  Role,
  TextChannel,
} from "discord.js";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export interface AnnouncementOptions {
  content?: string;
  embed?: any;
  pingEveryone?: boolean;
  pingHere?: boolean;
  pingRoles?: string[];
}

export class AnnouncementService {
  canManageMessages(member: any): boolean {
    return member.permissions.has(PermissionsBitField.Flags.ManageMessages);
  }

  canMentionEveryone(member: any): boolean {
    return member.permissions.has(PermissionsBitField.Flags.MentionEveryone);
  }

  async send(
    channel: TextChannel,
    options: AnnouncementOptions,
  ): Promise<void> {
    const pingParts: string[] = [];

    if (options.pingEveryone) {
      pingParts.push("@everyone");
    }
    if (options.pingHere) {
      pingParts.push("@here");
    }
    if (options.pingRoles && options.pingRoles.length > 0) {
      for (const roleId of options.pingRoles) {
        pingParts.push(`<@&${roleId}>`);
      }
    }

    const contentParts: string[] = [];
    if (options.content) contentParts.push(options.content);
    if (pingParts.length > 0) contentParts.push(pingParts.join(" "));

    const payload: any = {};
    if (contentParts.length > 0) payload.content = contentParts.join("\n\n");
    if (options.embed) payload.embeds = [options.embed];

    await channel.send(payload);
    Logger.info(
      `Anúncio enviado em ${channel.id}`,
      LogCategory.PRODUCTION,
      "AnnouncementService",
    );
  }

  async edit(
    channel: TextChannel,
    messageId: string,
    options: AnnouncementOptions,
  ): Promise<void> {
    const message = await channel.messages.fetch(messageId);
    const payload: any = {};
    if (options.content) payload.content = options.content;
    if (options.embed) payload.embeds = [options.embed];
    await message.edit(payload);
    Logger.info(
      `Anúncio ${messageId} editado em ${channel.id}`,
      LogCategory.PRODUCTION,
      "AnnouncementService",
    );
  }

  async fetchChannels(guild: Guild): Promise<TextChannel[]> {
    const channels = await guild.channels.fetch();
    return [...channels.filter(
      (c): c is TextChannel => c !== null && c !== undefined && c.isTextBased() && !c.isDMBased() && "send" in c,
    ).values()];
  }

  async fetchRoles(guild: Guild): Promise<Role[]> {
    const roles = await guild.roles.fetch();
    return [...roles.filter((r) => r.name !== "@everyone").sort((a, b) => b.position - a.position).values()];
  }
}


