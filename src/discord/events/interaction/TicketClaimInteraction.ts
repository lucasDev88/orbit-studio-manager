import { ButtonInteraction, MessageFlags } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketService } from "../../../domain/services/ticket/TicketService";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { Logger, LogCategory } from "../../../database/utils/Logger";

export class TicketClaimInteraction {
  public readonly customId = "ticket_claim";

  public async execute(interaction: ButtonInteraction): Promise<void> {
    try {
      const ticketRepository = Container.resolve(TicketRepository);
      const ticketService = Container.resolve(TicketService);

      const ticket = await ticketRepository.findByChannel(interaction.channelId);

      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      if (ticket.claimedBy) {
        await interaction.reply({
          content: `❌ Este ticket já foi assumido por <@${ticket.claimedBy}>.`,
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      // ADR-04 — claim atômico
      const claimed = await ticketService.claim(ticket._id.toString(), interaction.user.id);

      if (!claimed) {
        await interaction.reply({
          content: "❌ Não foi possível assumir o ticket. Tente novamente.",
          flags: MessageFlags.Ephemeral,
        });
        return;
      }

      await interaction.reply({
        content: `✅ <@${interaction.user.id}> assumiu este ticket.`,
      });

      Logger.info(
        `Ticket ${ticket._id} assumido por ${interaction.user.id}`,
        LogCategory.TICKET,
        "TicketClaimInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao assumir ticket: ${error.message}`, LogCategory.TICKET, "TicketClaimInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: "❌ Erro ao assumir ticket.", flags: MessageFlags.Ephemeral });
      }
    }
  }
}