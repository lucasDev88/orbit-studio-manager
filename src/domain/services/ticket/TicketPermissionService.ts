import { OverwriteResolvable, PermissionFlagsBits } from "discord.js";

export class TicketPermissionService {
  public build(
    guildId: string,

    customerId: string,

    staffRoleId: string,
  ): OverwriteResolvable[] {
    return [
      {
        id: guildId,
        deny: [PermissionFlagsBits.ViewChannel],
      },

      {
        id: customerId,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.ReadMessageHistory,
        ],
      },

      {
        id: staffRoleId,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ManageMessages,
          PermissionFlagsBits.ReadMessageHistory,
        ],
      },
    ];
  }
}
