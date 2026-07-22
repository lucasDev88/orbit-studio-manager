import {
  Client,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextChannel,
  Guild,
} from "discord.js";
import { PaymentRequestRepository } from "../repositories/PaymentRequestRepository";
import { PaymentRepository } from "../repositories/PaymentRepository";
import { OrderRepository } from "../repositories/OrderRepository";
import { TicketRepository } from "../repositories/TicketRepository";
import { ServiceRepository } from "../repositories/ServiceRepository";
import { ConfigService } from "./ConfigService";
import {
  IPaymentRequest,
  PaymentRequestStatus,
} from "../models/PaymentRequest";
import { PaymentStatus } from "../models/Payment";
import { OrderStatus } from "../models/Order";
import { DeliveryType } from "../models/Service";
import { Logger, LogCategory } from "../../database/utils/Logger";

export class PaymentApprovalService {
  private client: Client | null = null;

  constructor(
    private readonly paymentRequestRepository: PaymentRequestRepository,
    private readonly paymentRepository: PaymentRepository,
    private readonly orderRepository: OrderRepository,
    private readonly ticketRepository: TicketRepository,
    private readonly serviceRepository: ServiceRepository,
    private readonly configService: ConfigService,
  ) {}

  public setClient(client: Client): void {
    this.client = client;
  }

  public async submitForApproval(data: {
    guildId: string;
    ticketId: string;
    orderId: string;
    customerId: string;
    requestedBy: string;
    amount: number;
    notes?: string;
    receiptAttachmentUrl?: string;
    paymentId?: string;
  }): Promise<IPaymentRequest> {
    const existing = await this.paymentRequestRepository.findByOrder(data.orderId);
    if (existing && existing.status === PaymentRequestStatus.PENDING) {
      return existing;
    }

    const paymentRequest = await this.paymentRequestRepository.create({
      guildId: data.guildId,
      ticketId: data.ticketId as any,
      orderId: data.orderId as any,
      paymentId: data.paymentId as any,
      customerId: data.customerId,
      requestedBy: data.requestedBy,
      amount: data.amount,
      notes: data.notes,
      receiptAttachmentUrl: data.receiptAttachmentUrl,
      status: PaymentRequestStatus.PENDING,
      history: [
        {
          status: PaymentRequestStatus.PENDING,
          changedBy: data.requestedBy,
          changedAt: new Date(),
          reason: "Solicitação de pagamento enviada para aprovação",
        },
      ],
    });

    Logger.info(
      `Payment request created: ${paymentRequest._id} — order: ${data.orderId}`,
      LogCategory.PAYMENT,
      "PaymentApprovalService",
    );

    return paymentRequest;
  }

  public async sendToLogChannel(
    guild: Guild,
    paymentRequest: IPaymentRequest,
  ): Promise<{ messageId: string; channelId: string } | null> {
    const config = await this.configService.getConfig(paymentRequest.guildId);
    const logChannelId = config.payments?.paymentLogChannelId;
    if (!logChannelId) return null;

    const channel = guild.channels.cache.get(logChannelId) as TextChannel;
    if (!channel) return null;

    const ticket = await this.ticketRepository.findById(
      paymentRequest.ticketId.toString(),
    );
    const order = await this.orderRepository.findById(
      paymentRequest.orderId.toString(),
    );

    const embed = new EmbedBuilder()
      .setColor(0xf59e0b)
      .setTitle("💳 Solicitação de Pagamento")
      .setDescription(
        [
          `**Cliente:** <@${paymentRequest.customerId}>`,
          `**Pedido:** #${order?.code ?? paymentRequest.orderId.toString()}`,
          `**Valor:** R$ ${paymentRequest.amount.toFixed(2)}`,
          `**Ticket:** <#${ticket?.channelId ?? "desconhecido"}>`,
          paymentRequest.notes ? `\n**Observações:** ${paymentRequest.notes}` : "",
          paymentRequest.receiptAttachmentUrl
            ? `\n**Comprovante:** [Baixar](${paymentRequest.receiptAttachmentUrl})`
            : "",
        ].join("\n"),
      )
      .setFooter({ text: `ID: ${paymentRequest._id}` })
      .setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`payment_approve:${paymentRequest._id}`)
        .setLabel("Aprovar")
        .setEmoji("✅")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`payment_reject:${paymentRequest._id}`)
        .setLabel("Rejeitar")
        .setEmoji("❌")
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId(`payment_revision:${paymentRequest._id}`)
        .setLabel("Solicitar Revisão")
        .setEmoji("📝")
        .setStyle(ButtonStyle.Secondary),
    );

    const message = await channel.send({ embeds: [embed], components: [row] });

    await this.paymentRequestRepository.update(paymentRequest._id.toString(), {
      logMessageId: message.id,
      logChannelId: channel.id,
    });

    return { messageId: message.id, channelId: channel.id };
  }

  public async approve(
    paymentRequestId: string,
    approvedBy: string,
  ): Promise<IPaymentRequest> {
    const pr = await this.paymentRequestRepository.findById(paymentRequestId);
    if (!pr) throw new Error("Solicitação de pagamento não encontrada.");
    if (pr.status !== PaymentRequestStatus.PENDING)
      throw new Error(
        `Solicitação está em "${pr.status}" — não é possível aprovar.`,
      );

    const now = new Date();

    const updated = await this.paymentRequestRepository.updateStatus(
      paymentRequestId,
      PaymentRequestStatus.APPROVED,
      approvedBy,
      {
        approvedBy,
        approvedAt: now,
      },
      "Pagamento aprovado pela equipe",
    );
    if (!updated) throw new Error("Erro ao aprovar pagamento.");

    const order = await this.orderRepository.findById(pr.orderId.toString());
    if (order) {
      await this.orderRepository.update(order._id.toString(), {
        status: OrderStatus.PAYMENT_CONFIRMED,
      });
    }

    if (pr.paymentId) {
      await this.paymentRepository.confirm(
        pr.paymentId.toString(),
        approvedBy,
      );
    }

    await this.updateLogChannelEmbed(pr.guildId, updated);

    Logger.success(
      `Payment request approved: ${paymentRequestId} by ${approvedBy}`,
      LogCategory.PAYMENT,
      "PaymentApprovalService",
    );

    return updated;
  }

  public async reject(
    paymentRequestId: string,
    rejectedBy: string,
    reason: string,
  ): Promise<IPaymentRequest> {
    const pr = await this.paymentRequestRepository.findById(paymentRequestId);
    if (!pr) throw new Error("Solicitação de pagamento não encontrada.");

    const updated = await this.paymentRequestRepository.updateStatus(
      paymentRequestId,
      PaymentRequestStatus.REJECTED,
      rejectedBy,
      {
        rejectedBy,
        rejectedAt: new Date(),
        rejectionReason: reason,
      },
      reason,
    );
    if (!updated) throw new Error("Erro ao rejeitar pagamento.");

    if (pr.paymentId) {
      await this.paymentRepository.updateStatus(
        pr.paymentId.toString(),
        PaymentStatus.CANCELLED,
        rejectedBy,
        reason,
      );
    }

    await this.updateLogChannelEmbed(pr.guildId, updated);

    Logger.info(
      `Payment request rejected: ${paymentRequestId} by ${rejectedBy} — reason: ${reason}`,
      LogCategory.PAYMENT,
      "PaymentApprovalService",
    );

    return updated;
  }

  public async requestRevision(
    paymentRequestId: string,
    requestedBy: string,
    reason: string,
  ): Promise<IPaymentRequest> {
    const pr = await this.paymentRequestRepository.findById(paymentRequestId);
    if (!pr) throw new Error("Solicitação de pagamento não encontrada.");

    const updated = await this.paymentRequestRepository.updateStatus(
      paymentRequestId,
      PaymentRequestStatus.WAITING_CUSTOMER,
      requestedBy,
      {
        revisionRequestedBy: requestedBy,
        revisionReason: reason,
      },
      reason,
    );
    if (!updated) throw new Error("Erro ao solicitar revisão.");

    await this.updateLogChannelEmbed(pr.guildId, updated);

    Logger.info(
      `Payment request revision requested: ${paymentRequestId} by ${requestedBy}`,
      LogCategory.PAYMENT,
      "PaymentApprovalService",
    );

    return updated;
  }

  public async confirmReceipt(
    paymentRequestId: string,
    attachmentUrl?: string,
  ): Promise<IPaymentRequest> {
    const pr = await this.paymentRequestRepository.findById(paymentRequestId);
    if (!pr) throw new Error("Solicitação de pagamento não encontrada.");

    if (pr.status !== PaymentRequestStatus.APPROVED)
      throw new Error("Pagamento ainda não foi aprovado.");

    const now = new Date();

    const updated = await this.paymentRequestRepository.updateStatus(
      paymentRequestId,
      PaymentRequestStatus.DELIVERED,
      pr.customerId,
      {
        deliveredAt: now,
        confirmedBy: pr.customerId,
        confirmedAt: now,
        ...(attachmentUrl ? { receiptAttachmentUrl: attachmentUrl } : {}),
      },
      "Cliente confirmou recebimento",
    );
    if (!updated) throw new Error("Erro ao confirmar recebimento.");

    const order = await this.orderRepository.findById(pr.orderId.toString());
    if (order) {
      await this.orderRepository.update(order._id.toString(), {
        status: OrderStatus.COMPLETED,
      });
    }

    await this.updateLogChannelEmbed(pr.guildId, updated);

    Logger.success(
      `Payment request delivered: ${paymentRequestId} — order completed`,
      LogCategory.PAYMENT,
      "PaymentApprovalService",
    );

    return updated;
  }

  public async resubmit(
    paymentRequestId: string,
    resubmittedBy: string,
    notes?: string,
    attachmentUrl?: string,
  ): Promise<IPaymentRequest> {
    const pr = await this.paymentRequestRepository.findById(paymentRequestId);
    if (!pr) throw new Error("Solicitação de pagamento não encontrada.");
    if (pr.status !== PaymentRequestStatus.WAITING_CUSTOMER)
      throw new Error("Não há revisão pendente para esta solicitação.");

    const updated = await this.paymentRequestRepository.updateStatus(
      paymentRequestId,
      PaymentRequestStatus.PENDING,
      resubmittedBy,
      {
        notes: notes ?? pr.notes,
        ...(attachmentUrl ? { receiptAttachmentUrl: attachmentUrl } : {}),
        revisionRequestedBy: null,
        revisionReason: null,
      },
      "Cliente reenviou comprovante",
    );
    if (!updated) throw new Error("Erro ao reenviar solicitação.");

    await this.updateLogChannelEmbed(pr.guildId, updated);

    Logger.info(
      `Payment request resubmitted: ${paymentRequestId}`,
      LogCategory.PAYMENT,
      "PaymentApprovalService",
    );

    return updated;
  }

  public async executeDelivery(
    guild: Guild,
    paymentRequest: IPaymentRequest,
  ): Promise<string | null> {
    const service = await this.serviceRepository.findById(
      (await this.orderRepository.findById(paymentRequest.orderId.toString()))
        ?.serviceId?.toString() ?? "",
    );
    if (!service || !service.autoDelivery || !service.deliveryType) return null;

    const config = service.deliveryConfig;
    if (!config) return null;

    let deliveryMessage = "";

    switch (service.deliveryType) {
      case DeliveryType.ROLE:
        if (config.roleId) {
          const member = await guild.members.fetch(paymentRequest.customerId);
          if (member) {
            await member.roles.add(config.roleId);
            deliveryMessage = `<@&${config.roleId}>`;
          }
        }
        break;

      case DeliveryType.COUPON:
        deliveryMessage = config.couponTemplate ?? "Cupom disponível";
        break;

      case DeliveryType.KEY:
        if (config.redeemKeys && config.redeemKeys.length > 0) {
          const key = config.redeemKeys.shift()!;
          deliveryMessage = `\`${key}\``;
          await this.serviceRepository.update(service._id.toString(), {
            deliveryConfig: { ...config, redeemKeys: config.redeemKeys },
          } as any);
        }
        break;

      case DeliveryType.LINK:
        deliveryMessage = config.downloadUrl ?? "Link indisponível";
        break;

      case DeliveryType.TEXT:
        deliveryMessage = config.customText ?? "Conteúdo disponível";
        break;
    }

    return deliveryMessage || null;
  }

  private async updateLogChannelEmbed(
    guildId: string,
    pr: IPaymentRequest,
  ): Promise<void> {
    if (!pr.logMessageId || !pr.logChannelId) return;

    try {
      if (!this.client) return;
      const guild = await this.client.guilds.fetch(guildId);
      if (!guild) return;

      const channel = guild.channels.cache.get(pr.logChannelId) as TextChannel;
      if (!channel) return;

      const message = await channel.messages.fetch(pr.logMessageId);
      if (!message) return;

      const colorMap: Record<string, number> = {
        pending: 0xf59e0b,
        waiting_customer: 0x3b82f6,
        approved: 0x22c55e,
        rejected: 0xef4444,
        delivered: 0x8b5cf6,
      };

      const statusLabels: Record<string, string> = {
        pending: "⏳ Pendente",
        waiting_customer: "🔍 Aguardando Revisão",
        approved: "✅ Aprovado",
        rejected: "❌ Rejeitado",
        delivered: "📦 Entregue",
      };

      const embed = EmbedBuilder.from(message.embeds[0])
        .setColor(colorMap[pr.status] ?? 0x6b7280)
        .setFooter({
          text: `ID: ${pr._id} · Status: ${statusLabels[pr.status] ?? pr.status}`,
        });

      if (
        pr.status === PaymentRequestStatus.APPROVED ||
        pr.status === PaymentRequestStatus.REJECTED ||
        pr.status === PaymentRequestStatus.DELIVERED
      ) {
        await message.edit({ embeds: [embed], components: [] });
      } else {
        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`payment_approve:${pr._id}`)
            .setLabel("Aprovar")
            .setEmoji("✅")
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId(`payment_reject:${pr._id}`)
            .setLabel("Rejeitar")
            .setEmoji("❌")
            .setStyle(ButtonStyle.Danger),
          new ButtonBuilder()
            .setCustomId(`payment_revision:${pr._id}`)
            .setLabel("Solicitar Revisão")
            .setEmoji("📝")
            .setStyle(ButtonStyle.Secondary),
        );
        await message.edit({ embeds: [embed], components: [row] });
      }
    } catch (error) {
      Logger.error(
        `Erro ao atualizar embed no canal de log: ${error}`,
        LogCategory.PAYMENT,
        "PaymentApprovalService",
      );
    }
  }
}
