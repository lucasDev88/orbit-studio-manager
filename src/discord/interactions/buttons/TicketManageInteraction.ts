import { ButtonInteraction, MessageFlags } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { OrderRepository } from "../../../domain/repositories/OrderRepository";
import { ConfigService } from "../../../domain/services/ConfigService";
import { TicketManageEmbed } from "../../components/embeds/TicketManageEmbed";
import { TicketManageButtons } from "../../components/buttons/TicketManageButtons";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketManageInteraction {
  public readonly customId = "ticket_manage";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);

      const ticket = await ticketRepository.findByChannel(interaction.channelId);
      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      const order = await orderRepository.findById(ticket.orderId.toString());
      if (!order) {
        await interaction.reply({ content: "❌ Pedido não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      const configService = Container.resolve(ConfigService);
      const guildConfig = await configService.getConfig(interaction.guildId!);
      const manageEmbed = new TicketManageEmbed(guildConfig.embeds ?? {});
      const embed = manageEmbed.build(ticket, order);
      const buttons = new TicketManageButtons();

      await interaction.reply({
        embeds: [embed],
        components: [
          buttons.buildStatusSelect(),
          buttons.buildActions(),
          buttons.buildPaymentActions(),
          buttons.buildDeliveryActions(),
        ],
        flags: MessageFlags.Ephemeral,
      });
    } catch (error: any) {
      Logger.error(`Erro ao gerenciar ticket: ${error.message}`, LogCategory.TICKET, "TicketManageInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: "❌ Erro ao abrir painel.", flags: MessageFlags.Ephemeral });
      }
    }
  }
}