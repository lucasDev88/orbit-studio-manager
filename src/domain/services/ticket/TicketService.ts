import { AttachmentBuilder, ChannelType, Client, Guild, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { ServiceService } from "../ServiceService";
import { ConfigService } from "../ConfigService";
import { TicketRepository } from "../../repositories/TicketRepository";
import { TicketChannelService } from "./TicketChannelService";
import { TranscriptService } from "../TranscriptService";
import { ITicket, TicketStatus } from "../../models/Ticket";
import { IOrder } from "../../models/Order";
import { TicketEmbed } from "../../../discord/components/embeds/TicketEmbed";
import { TicketButtons } from "../../../discord/components/buttons/TicketButtons";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketService {
  private readonly repository = Container.resolve(TicketRepository);
  private readonly channels = Container.resolve(TicketChannelService);
  private readonly serviceService = Container.resolve(ServiceService);
  private readonly transcriptService = new TranscriptService();
  private readonly ticketEmbed = new TicketEmbed();
  private readonly ticketButtons = new TicketButtons();

  public async create(data: {
    orderId: string;
    guildId: string;
    ownerId: string;
    client: Client;
  }): Promise<ITicket> {
    const guild = await data.client.guilds.fetch(data.guildId);

    const { Order } = await import("../../models/Order.js");
    const order = await Order.findById(data.orderId);
    if (!order) throw new Error("Pedido não encontrado.");

    const guildConfig = await this.getConfig().getConfig(data.guildId);
    const channels = guildConfig.channels ?? {};
    const roles = guildConfig.roles ?? {};

    const { Config } = await import("../../../database/config/Config.js");
    const categoryId = channels.ticketCategory || Config.TICKET_CATEGORY_ID;
    const staffRoleId = roles.staff || Config.STAFF_ROLE_ID;

    return await this.createTicket(
      guild,
      categoryId,
      data.ownerId,
      order,
      staffRoleId,
    );
  }

  private getConfig(): ConfigService {
    return Container.resolve(ConfigService);
  }

  public async createTicket(
    guild: Guild,
    categoryId: string,
    customerId: string,
    order: IOrder,
    staffRoleId: string,
  ): Promise<ITicket> {
    const existing = await this.repository.findByOrder(order._id);
    if (existing) return existing;

    const category = guild.channels.cache.get(categoryId);
    if (!category || category.type !== ChannelType.GuildCategory) {
      throw new Error("Categoria de ticket inválida. Configure a categoria de tickets nas Configurações Globais ou defina TICKET_CATEGORY_ID no .env");
    }

    const channel = await this.channels.create(
      guild,
      category,
      customerId,
      order.code,
      staffRoleId,
    );

    const ticket = await this.repository.create({
      orderId: order._id,
      guildId: guild.id,
      ownerId: customerId,
      channelId: channel.id,
      status: TicketStatus.OPEN,
    });

    const serviceId =
      typeof order.serviceId === "object" && "_id" in (order.serviceId as any)
        ? (order.serviceId as any)._id.toString()
        : order.serviceId.toString();

    const service = await this.serviceService.findById(serviceId);
    if (!service) throw new Error("Serviço do pedido não encontrado.");

    const configService = Container.resolve(ConfigService);
    const guildConfig = await configService.getConfig(guild.id);
    if (guildConfig.embeds) {
      this.ticketEmbed.setConfig(guildConfig.embeds);
    }

    await channel.send({
      embeds: [this.ticketEmbed.build(ticket, order, service)],
      components: [this.ticketButtons.build()],
    });

    Logger.success(
      `Ticket criado: ${channel.id} — pedido: ${order.code}`,
      LogCategory.TICKET,
      "TicketService",
    );

    return ticket;
  }

  public async claim(ticketId: string, userId: string): Promise<ITicket | null> {
    return await this.repository.findOneAndUpdate(
      { _id: ticketId, status: TicketStatus.OPEN },
      { status: TicketStatus.CLAIMED, claimedBy: userId, claimedAt: new Date() },
    );
  }

  public async close(ticketId: string, userId: string): Promise<ITicket | null> {
    return await this.repository.findOneAndUpdate(
      { _id: ticketId, status: { $in: [TicketStatus.OPEN, TicketStatus.CLAIMED] } },
      { status: TicketStatus.CLOSED, closedBy: userId, closedAt: new Date() },
    );
  }

  public async reopen(ticketId: string): Promise<ITicket | null> {
    return await this.repository.findOneAndUpdate(
      { _id: ticketId, status: TicketStatus.CLOSED },
      { status: TicketStatus.OPEN, closedBy: null, closedAt: null },
    );
  }

  public async archive(ticketId: string): Promise<ITicket | null> {
    return await this.repository.updateStatus(ticketId, TicketStatus.ARCHIVED);
  }

  public async generateTranscript(channel: TextChannel): Promise<AttachmentBuilder> {
    const content = await this.transcriptService.generate(channel);
    const buffer = Buffer.from(content, "utf-8");

    return new AttachmentBuilder(buffer, {
      name: `transcript-${channel.name}-${Date.now()}.txt`,
    });
  }
}