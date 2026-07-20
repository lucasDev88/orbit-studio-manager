import { ModalSubmitInteraction, MessageFlags } from "discord.js";

import { Container } from "../../../app/container/Container";
import { CartService } from "../../../domain/services/CartService";
import { OrderService } from "../../../domain/services/OrderService";
import { TicketService } from "../../../domain/services/ticket/TicketService";
import { ServiceService } from "../../../domain/services/ServiceService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class ServiceModalInteraction {
  public readonly customId = "service_modal";

  public async execute(interaction: ModalSubmitInteraction): Promise<void> {
    const serviceId = interaction.customId.replace("service_modal_", "");

    const cartService = Container.resolve(CartService);
    const orderService = Container.resolve(OrderService);
    const ticketService = Container.resolve(TicketService);
    const serviceService = Container.resolve(ServiceService);

    const service = await serviceService.findById(serviceId);

    if (!service) {
      await interaction.reply({
        content: "❌ Serviço não encontrado.",

        flags: MessageFlags.Ephemeral,
      });

      return;
    }

    const briefing = service.questions.slice(0, 5).map((q) => ({
      question: q.text,
      answer: interaction.fields.getTextInputValue(`q_${q.order}`) ?? "",
    }));

    try {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });

      const cart = await cartService.create({
        customerId: interaction.user.id,
        guildId: interaction.guildId!,
        serviceId,
      });

      await cartService.setBriefing(cart._id.toString(), briefing);

      const order = await orderService.createFromCart(
        cart._id.toString(),
        interaction.guildId!,
      );

      const ticket = await ticketService.create({
        orderId: order._id.toString(),
        guildId: interaction.guildId!,
        ownerId: interaction.user.id,
        client: interaction.client,
      });

      await orderService.setTicketChannel(
        order._id.toString(),
        ticket.channelId,
      );

      await interaction.editReply({
        content:
          `✅ Pedido criado!\n\n` +
          `Código: **${order.code}**\n` +
          `Serviço: **${service.name}**`,
      });

      Logger.success(
        `Pedido ${order.code} criado — ticket: ${ticket.channelId}`,
        LogCategory.PURCHASE,
        "ServiceModalInteraction",
      );
    } catch (error: any) {
      Logger.error(
        `Erro ao criar pedido via ServiceModalInteraction: ${error.message}`,
        LogCategory.PURCHASE,
        "ServiceModalInteraction",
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
}
