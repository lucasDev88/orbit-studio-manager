import { ModalSubmitInteraction, MessageFlags, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { OrderService } from "../../../domain/services/OrderService";
import { OrderStatus } from "../../../domain/models/Order";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketPriceSubmitInteraction {
  public async execute(interaction: ModalSubmitInteraction): Promise<void> {
    try {
      const channelId = interaction.customId.split(":")[1];
      const priceRaw = interaction.fields.getTextInputValue("price");
      const price = parseFloat(priceRaw.replace(",", "."));

      if (isNaN(price) || price <= 0) {
        await interaction.reply({ content: "❌ Valor inválido.", flags: MessageFlags.Ephemeral });
        return;
      }

      const ticketRepository = Container.resolve(TicketRepository);
      const orderService = Container.resolve(OrderService);

      const ticket = await ticketRepository.findByChannel(channelId);
      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      await orderService.setPrice(ticket.orderId.toString(), price);

      // Avança status para aguardando pagamento automaticamente
      await orderService.updateStatus(ticket.orderId.toString(), OrderStatus.WAITING_PAYMENT);

      await interaction.reply({
        content: `✅ Preço definido: **R$ ${price.toFixed(2)}**\nStatus atualizado para **Aguardando Pagamento**.`,
        flags: MessageFlags.Ephemeral,
      });

      // Notifica no canal do ticket
      if (interaction.channel instanceof TextChannel) {
        await interaction.channel.send(`💰 O valor do seu pedido foi definido: **R$ ${price.toFixed(2)}**\nAguardando pagamento.`)
      }

      Logger.info(
        `Preço definido: R$ ${price} — pedido: ${ticket.orderId}`,
        LogCategory.PURCHASE,
        "TicketPriceSubmitInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao definir preço: ${error.message}`, LogCategory.PURCHASE, "TicketPriceSubmitInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: "❌ Erro ao definir preço.", flags: MessageFlags.Ephemeral });
      }
    }
  }
}