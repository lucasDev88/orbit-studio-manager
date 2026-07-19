import { ButtonInteraction, MessageFlags, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { TicketService } from "../../../domain/services/ticket/TicketService";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketReopenInteraction {
  public readonly customId = "ticket_reopen";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      const ticketRepository = Container.resolve(TicketRepository);
      const ticketService = Container.resolve(TicketService);

      const ticket = await ticketRepository.findByChannel(interaction.channelId);
      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      await ticketService.reopen(ticket._id.toString());

      // Remove prefixo "fechado-" do nome do canal se existir
      if (interaction.channel instanceof TextChannel) {
        const name = interaction.channel.name.replace("fechado-", "").substring(0, 100);
        await interaction.channel.edit({ name }).catch(() => {});
      }

      await interaction.reply({ content: "🔓 Ticket reaberto.", flags: MessageFlags.Ephemeral });

      Logger.info(
        `Ticket ${ticket._id} reaberto por ${interaction.user.id}`,
        LogCategory.TICKET,
        "TicketReopenInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao reabrir ticket: ${error.message}`, LogCategory.TICKET, "TicketReopenInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: "❌ Erro ao reabrir ticket.", flags: MessageFlags.Ephemeral });
      }
    }
  }
}