import { OrderRepository } from "../repositories/OrderRepository";
import { CartService } from "./CartService";
import { CustomerService } from "./CustomerService";
import { IOrder, OrderStatus } from "../models/Order";
import { PriceType } from "../models/Service";
import { Logger, LogCategory } from "../../database/utils/Logger";
import { randomBytes } from "crypto";

export class OrderService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly cartService: CartService,
    private readonly customerService: CustomerService,
  ) {}

  public async createFromCart(cartId: string, guildId: string): Promise<IOrder> {
    const cart = await this.cartService.findById(cartId);
    if (!cart) throw new Error("Carrinho não encontrado ou expirado.");

    await this.customerService.findOrCreate(cart.customerId);

    const code = this.generateCode();

    const status =
      cart.item.priceType === PriceType.CUSTOM_QUOTE
        ? OrderStatus.WAITING_QUOTE
        : OrderStatus.WAITING_PAYMENT;

    const price =
      cart.item.priceType === PriceType.FIXED
        ? cart.item.fixedPrice
        : undefined;

    const order = await this.orderRepository.create({
      code,
      customerId: cart.customerId,
      guildId,
      serviceId: cart.item.serviceId as any,
      panelId: cart.panelId as any,
      price,
      status,
      briefing: cart.briefing,
      history: [
        {
          status,
          changedBy: "system",
          changedAt: new Date(),
          note: "Pedido criado",
        },
      ],
    });

    await this.cartService.delete(cartId);

    Logger.success(
      `Pedido criado: ${code} — status: ${status}`,
      LogCategory.PURCHASE,
      "OrderService",
    );

    return order;
  }

  public async findById(id: string): Promise<IOrder | null> {
    return await this.orderRepository.findById(id);
  }

  public async findByCode(code: string): Promise<IOrder | null> {
    return await this.orderRepository.findByCode(code);
  }

  public async findByCustomer(customerId: string): Promise<IOrder[]> {
    return await this.orderRepository.findByCustomer(customerId);
  }

  public async findActive(guildId: string): Promise<IOrder[]> {
    return await this.orderRepository.findActive(guildId);
  }

  public async findAll(guildId: string): Promise<IOrder[]> {
    return await this.orderRepository.findAll(guildId);
  }

  public async updateStatus(
    id: string,
    status: OrderStatus,
    changedBy: string = "system",
    note?: string,
  ): Promise<IOrder | null> {
    const order = await this.orderRepository.updateStatus(id, status, changedBy, note);

    if (order) {
      Logger.info(
        `Pedido ${order.code} → ${status} por ${changedBy}`,
        LogCategory.PURCHASE,
        "OrderService",
      );
    }

    return order;
  }

  public async assign(id: string, userId: string): Promise<IOrder | null> {
    const order = await this.orderRepository.assign(id, userId);

    if (order) {
      Logger.info(
        `Pedido ${order.code} atribuído a ${userId}`,
        LogCategory.PURCHASE,
        "OrderService",
      );
    }

    return order;
  }

  public async setTicketChannel(id: string, channelId: string): Promise<IOrder | null> {
    return await this.orderRepository.update(id, { ticketChannelId: channelId });
  }

  public async setPrice(id: string, price: number): Promise<IOrder | null> {
    return await this.orderRepository.update(id, { price });
  }

  private generateCode(): string {
    return `ORB-${randomBytes(3).toString("hex").toUpperCase()}`;
  }
}