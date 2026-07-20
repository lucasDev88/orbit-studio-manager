import { DeliveryRepository } from "../repositories/DeliveryRepository";
import { RevisionRepository } from "../repositories/RevisionRepository";
import { OrderService } from "./OrderService";
import { ServiceRepository } from "../repositories/ServiceRepository";
import { IDelivery, DeliveryType } from "../models/Delivery";
import { IRevision, RevisionStatus } from "../models/Revision";
import { OrderStatus } from "../models/Order";
import { Logger, LogCategory } from "../../database/utils/Logger";

export class DeliveryService {
  constructor(
    private readonly deliveryRepository: DeliveryRepository,
    private readonly revisionRepository: RevisionRepository,
    private readonly orderService: OrderService,
    private readonly serviceRepository: ServiceRepository,
  ) {}

  public async deliver(data: {
    orderId: string;
    guildId: string;
    deliveredBy: string;
    type: DeliveryType;
    content: string;
    note?: string;
  }): Promise<IDelivery> {
    const count = await this.deliveryRepository.countByOrder(data.orderId);

    const delivery = await this.deliveryRepository.create({
      ...data,
      orderId: data.orderId as any,
      version: count + 1,
    });

    // Atualiza status do pedido para aguardando aprovação
    await this.orderService.updateStatus(
      data.orderId,
      OrderStatus.WAITING_APPROVAL,
      data.deliveredBy,
      `Entrega v${count + 1}`,
    );

    Logger.success(
      `Entrega v${count + 1} registrada — pedido: ${data.orderId}`,
      LogCategory.PRODUCTION,
      "DeliveryService",
    );

    return delivery;
  }

  public async requestRevision(data: {
    orderId: string;
    guildId: string;
    requestedBy: string;
    description: string;
  }): Promise<IRevision> {
    const order = await this.orderService.findById(data.orderId);
    if (!order) throw new Error("Pedido não encontrado.");

    // Busca limite de revisões do serviço
    const serviceId =
      typeof order.serviceId === "object" && "_id" in (order.serviceId as any)
        ? (order.serviceId as any)._id.toString()
        : order.serviceId.toString();

    const service = await this.serviceRepository.findById(serviceId);
    const maxRevisions = service?.maxRevisions ?? 2;

    const count = await this.revisionRepository.countByOrder(data.orderId);

    if (count >= maxRevisions) {
      throw new Error(
        `Limite de revisões atingido (${maxRevisions}/${maxRevisions}).`,
      );
    }

    const revision = await this.revisionRepository.create({
      orderId: data.orderId as any,
      guildId: data.guildId,
      requestedBy: data.requestedBy,
      description: data.description,
      number: count + 1,
      status: RevisionStatus.PENDING,
    });

    // Atualiza status do pedido
    await this.orderService.updateStatus(
      data.orderId,
      OrderStatus.IN_REVIEW,
      data.requestedBy,
      `Revisão ${count + 1}`,
    );

    Logger.info(
      `Revisão ${count + 1}/${maxRevisions} solicitada — pedido: ${data.orderId}`,
      LogCategory.PRODUCTION,
      "DeliveryService",
    );

    return revision;
  }

  public async approveDelivery(orderId: string, approvedBy: string): Promise<void> {
    await this.orderService.updateStatus(
      orderId,
      OrderStatus.COMPLETED,
      approvedBy,
      "Entrega aprovada pelo cliente",
    );

    Logger.success(
      `Entrega aprovada — pedido: ${orderId} por ${approvedBy}`,
      LogCategory.PRODUCTION,
      "DeliveryService",
    );
  }

  public async resolveRevision(
    revisionId: string,
    resolvedBy: string,
  ): Promise<IRevision | null> {
    return await this.revisionRepository.updateStatus(
      revisionId,
      RevisionStatus.RESOLVED,
      resolvedBy,
    );
  }

  public async findDeliveriesByOrder(orderId: string): Promise<IDelivery[]> {
    return await this.deliveryRepository.findByOrder(orderId);
  }

  public async findRevisionsByOrder(orderId: string): Promise<IRevision[]> {
    return await this.revisionRepository.findByOrder(orderId);
  }

  public async getRevisionCount(orderId: string): Promise<number> {
    return await this.revisionRepository.countByOrder(orderId);
  }
}