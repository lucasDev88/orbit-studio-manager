import {
  Guild,
  GuildMember,
  User,
  PermissionFlagsBits,
} from "discord.js";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class MemberService {
  async resolveMember(guild: Guild, userId: string): Promise<GuildMember | null> {
    try {
      return await guild.members.fetch(userId);
    } catch {
      return null;
    }
  }

  canInteract(executor: GuildMember, target: GuildMember): boolean {
    return executor.id !== target.id
      && executor.roles.highest.comparePositionTo(target.roles.highest) > 0
      && executor.permissions.has(PermissionFlagsBits.Administrator) === false
        ? executor.roles.highest.comparePositionTo(target.roles.highest) > 0
        : true;
  }

  canBan(executor: GuildMember): boolean {
    return executor.permissions.has(PermissionFlagsBits.BanMembers);
  }

  canKick(executor: GuildMember): boolean {
    return executor.permissions.has(PermissionFlagsBits.KickMembers);
  }

  canTimeout(executor: GuildMember): boolean {
    return executor.permissions.has(PermissionFlagsBits.ModerateMembers);
  }

  async ban(
    guild: Guild,
    targetId: string,
    reason?: string,
    deleteMessageDays?: number,
  ): Promise<void> {
    await guild.bans.create(targetId, {
      reason: reason ?? "Ação administrativa",
      deleteMessageDays: deleteMessageDays ?? 0,
    });
    Logger.info(`Membro ${targetId} banido de ${guild.id}`, LogCategory.PRODUCTION, "MemberService");
  }

  async kick(guild: Guild, targetId: string, reason?: string): Promise<void> {
    const member = await this.resolveMember(guild, targetId);
    if (!member) throw new Error("Membro não encontrado no servidor.");
    await member.kick(reason ?? "Ação administrativa");
    Logger.info(`Membro ${targetId} expulso de ${guild.id}`, LogCategory.PRODUCTION, "MemberService");
  }

  async timeout(
    guild: Guild,
    targetId: string,
    durationMs: number,
    reason?: string,
  ): Promise<void> {
    const member = await this.resolveMember(guild, targetId);
    if (!member) throw new Error("Membro não encontrado no servidor.");
    await member.timeout(durationMs, reason ?? "Ação administrativa");
    Logger.info(`Membro ${targetId} silenciado em ${guild.id}`, LogCategory.PRODUCTION, "MemberService");
  }

  async removeTimeout(guild: Guild, targetId: string): Promise<void> {
    const member = await this.resolveMember(guild, targetId);
    if (!member) throw new Error("Membro não encontrado no servidor.");
    await member.timeout(null);
    Logger.info(`Timeout removido de ${targetId} em ${guild.id}`, LogCategory.PRODUCTION, "MemberService");
  }

  async sendDM(user: User, content: string): Promise<void> {
    const dm = await user.createDM();
    await dm.send(content);
    Logger.info(`DM enviada para ${user.id}`, LogCategory.PRODUCTION, "MemberService");
  }

  async sendDMEmbed(user: User, embed: any): Promise<void> {
    const dm = await user.createDM();
    await dm.send({ embeds: [embed] });
    Logger.info(`DM embed enviada para ${user.id}`, LogCategory.PRODUCTION, "MemberService");
  }

  formatDuration(ms: number): string {
    const minutes = Math.floor(ms / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days} dia(s)`;
    if (hours > 0) return `${hours} hora(s)`;
    return `${minutes} minuto(s)`;
  }

  getHierarchyError(
    executor: GuildMember,
    target: GuildMember,
  ): string | null {
    if (!executor.moderatable) {
      return "O bot não pode moderar este membro (hierarquia de cargos).";
    }
    if (!this.canInteract(executor, target)) {
      return "Você não pode moderar este membro (hierarquia de cargos).";
    }
    return null;
  }
}
