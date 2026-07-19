import { ButtonInteraction, MessageFlags } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { TicketStatus } from "../../../domain/models/Ticket";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketDeleteInteraction {
  public readonly customId = "ticket_delete";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      const ticketRepository = Container.resolve(TicketRepository);

      const ticket = await ticketRepository.findByChannel(interaction.channelId);

      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      await interaction.reply({ content: "🗑️ Deletando canal em 3 segundos..." });

      // Atualiza status para deletado
      await ticketRepository.updateStatus(ticket._id.toString(), TicketStatus.DELETED);

      // Aguarda 3 segundos e deleta o canal
      setTimeout(async () => {
        await interaction.channel?.delete().catch(() => {});
      }, 3000);

      Logger.warn(
        `Ticket ${ticket._id} deletado por ${interaction.user.id}`,
        LogCategory.TICKET,
        "TicketDeleteInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao deletar ticket: ${error.message}`, LogCategory.TICKET, "TicketDeleteInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: "❌ Erro ao deletar ticket.", flags: MessageFlags.Ephemeral });
      }
    }
  }
}