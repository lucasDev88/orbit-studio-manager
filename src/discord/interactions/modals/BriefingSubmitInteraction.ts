import {
  ModalSubmitInteraction,
  EmbedBuilder,
  TextChannel,
  ChannelType,
  PermissionFlagsBits,
  MessageFlags,
} from "discord.js";
import { Container } from "../../../app/container/Container";
import { CartService } from "../../../domain/services/CartService";
import { OrderService } from "../../../domain/services/OrderService";
import { ServiceService } from "../../../domain/services/ServiceService";
import { TicketService } from "../../../domain/services/ticket/TicketService";
import { PriceType } from "../../../domain/models/Service";
import { OrderStatus } from "../../../domain/models/Order";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class BriefingSubmitInteraction {
  public readonly customId = "briefing_submit";

    constructor(
    private readonly cartService: CartService,
    private readonly orderService: OrderService,
    private readonly ticketService: TicketService,
    private readonly serviceService: ServiceService,
  ) {}

    public async execute(interaction: ModalSubmitInteraction): Promise<void> {
    const cartId = interaction.customId.split(":")[1];

    const cart = await this.cartService.findById(cartId);
    if (!cart) {
      await interaction.reply({ content: "⏱️ Seu carrinho expirou.", flags: MessageFlags.Ephemeral });
      return;
    }

    const service = await this.serviceService.findById(cart.item.serviceId.toString());
    if (!service) {
      await interaction.reply({ content: "❌ Serviço não encontrado.", flags: MessageFlags.Ephemeral });
      return;
    }

    const briefing = service.questions.slice(0, 5).map((q: any) => ({
      question: q.text,
      answer: interaction.fields.getTextInputValue(`q_${q.order}`) ?? "",
    }));

    await this.cartService.setBriefing(cartId, briefing);
    await this.processOrder(interaction, cartId, briefing);
  }

  public async processOrder(
    interaction: ModalSubmitInteraction | any,
    cartId: string,
    briefing: { question: string; answer: string }[],
  ): Promise<void> {
    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const orderService = Container.resolve(OrderService);
      const ticketService = Container.resolve(TicketService);

      const order = await orderService.createFromCart(cartId, interaction.guildId!);

      // Cria ticket automaticamente
      const ticket = await ticketService.create({
        orderId: order._id.toString(),
        guildId: interaction.guildId!,
        ownerId: interaction.user.id,
        client: interaction.client,
      });

      // Vincula ticket ao pedido
      await orderService.setTicketChannel(order._id.toString(), ticket.channelId);

      // Resposta ao cliente
      const embed = this.buildConfirmationEmbed(order, ticket.channelId);

      await interaction.editReply({ embeds: [embed] });

      Logger.success(
        `Pedido ${order.code} criado — ticket: ${ticket.channelId}`,
        LogCategory.PURCHASE,
        "BriefingSubmitInteraction",
      );
    } catch (error: any) {
      Logger.error(
        `Erro ao criar pedido: ${error.message}`,
        LogCategory.PURCHASE,
        "BriefingSubmitInteraction",
      );

      if (interaction.replied || interaction.deferred) {
        await interaction.editReply({
          content: `❌ Erro ao criar pedido: ${error.message}`,
        });
      } else {
        await interaction.reply({
          content: `❌ Erro ao criar pedido: ${error.message}`,
          flags: MessageFlags.Ephemeral,
        });
      }
    }
  }

  private buildConfirmationEmbed(order: any, channelId: string): EmbedBuilder {
    const statusText =
      order.status === OrderStatus.WAITING_QUOTE
        ? "⏳ Aguardando orçamento da equipe"
        : "💳 Aguardando pagamento";

    return new EmbedBuilder()
      .setTitle("✅ Pedido Criado!")
      .setColor(0x8b5cf6)
      .setDescription(
        [
          `**Código:** \`${order.code}\``,
          `**Status:** ${statusText}`,
          `**Ticket:** <#${channelId}>`,
          "",
          "Acesse seu ticket para acompanhar o andamento.",
        ].join("\n"),
      )
      .setTimestamp();
  }
}