import { CategoryChannel, ChannelType, Guild, TextChannel } from "discord.js";

import { TicketPermissionService } from "./TicketPermissionService";

export class TicketChannelService {
  private readonly permissions = new TicketPermissionService();

  public async create(
    guild: Guild,

    category: CategoryChannel,

    customerId: string,

    orderCode: string,

    staffRoleId: string,
  ): Promise<TextChannel> {
    const channel = await guild.channels.create({
      name: `ticket-${orderCode.toLowerCase()}`,

      type: ChannelType.GuildText,

      parent: category,

      permissionOverwrites: this.permissions.build(
        guild.id,

        customerId,

        staffRoleId,
      ),
    });

    return channel;
  }
}
