import { EmbedBuilder, MessageFlags, ModalSubmitInteraction, TextChannel } from "discord.js";
import { Container } from "../../../app/container/Container";
import { TicketRepository } from "../../../domain/repositories/TicketRepository";
import { OrderRepository } from "../../../domain/repositories/OrderRepository";
import { DeliveryService } from "../../../domain/services/DeliveryService";
import { DeliveryType } from "../../../domain/models/Delivery";
import { Logger, LogCategory } from "../../../database/utils/Logger";

const TYPE_MAP: Record<string, DeliveryType> = {
  link: DeliveryType.LINK,
  file: DeliveryType.FILE,
  text: DeliveryType.TEXT,
  github: DeliveryType.GITHUB,
  drive: DeliveryType.DRIVE,
  figma: DeliveryType.FIGMA,
  other: DeliveryType.OTHER,
};

export class TicketDeliverSubmitInteraction {
  public async execute(interaction: ModalSubmitInteraction): Promise<void> {
    try {
      const channelId = interaction.customId.split(":")[1];
      const typeRaw = interaction.fields.getTextInputValue("type").toLowerCase();
      const content = interaction.fields.getTextInputValue("content");
      const note = interaction.fields.getTextInputValue("note") || undefined;
      const type = TYPE_MAP[typeRaw] ?? DeliveryType.OTHER;

      const ticketRepository = Container.resolve(TicketRepository);
      const orderRepository = Container.resolve(OrderRepository);
      const deliveryService = Container.resolve(DeliveryService);

      const ticket = await ticketRepository.findByChannel(channelId);
      if (!ticket) {
        await interaction.reply({ content: "❌ Ticket não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      const order = await orderRepository.findById(ticket.orderId.toString());
      if (!order) {
        await interaction.reply({ content: "❌ Pedido não encontrado.", flags: MessageFlags.Ephemeral });
        return;
      }

      const delivery = await deliveryService.deliver({
        orderId: order._id.toString(),
        guildId: interaction.guildId!,
        deliveredBy: interaction.user.id,
        type,
        content,
        note,
      });

      const embed = new EmbedBuilder()
        .setColor(0x8b5cf6)
        .setTitle(`📦 Entrega v${delivery.version}`)
        .setDescription(
          [
            `<@${order.customerId}>, sua entrega está pronta!`,
            "",
            `**Tipo:** ${type.toUpperCase()}`,
            `**Conteúdo:** ${content}`,
            note ? `**Observação:** ${note}` : "",
            "",
            "Use o botão **Aprovar Entrega** para finalizar ou **Solicitar Revisão** se precisar de ajustes.",
          ]
            .filter(Boolean)
            .join("\n"),
        )
        .setFooter({ text: `Pedido: ${order.code} · Entregue por ${interaction.user.tag}` })
        .setTimestamp();

      if (interaction.channel instanceof TextChannel) {
        await interaction.channel.send({ embeds: [embed] });
      }

      await interaction.reply({
        content: `✅ Entrega v${delivery.version} registrada com sucesso.`,
        flags: MessageFlags.Ephemeral,
      });

      Logger.success(
        `Entrega v${delivery.version} registrada — pedido: ${order.code}`,
        LogCategory.PRODUCTION,
        "TicketDeliverSubmitInteraction",
      );
    } catch (error: any) {
      Logger.error(`Erro ao registrar entrega: ${error.message}`, LogCategory.PRODUCTION, "TicketDeliverSubmitInteraction");
      if (!interaction.replied) {
        await interaction.reply({ content: `❌ ${error.message}`, flags: MessageFlags.Ephemeral });
      }
    }
  }
}