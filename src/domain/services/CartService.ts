import { CartRepository } from "../repositories/CartRepository";
import { ServiceRepository } from "../repositories/ServiceRepository";
import { ICart } from "../models/Cart";
import { Logger, LogCategory } from "../../database/utils/Logger";

const CART_TTL_MINUTES = 30;

export class CartService {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly serviceRepository: ServiceRepository,
  ) {}

  public async create(data: {
    customerId: string;
    guildId: string;
    panelId?: string;
    serviceId: string;
  }): Promise<ICart> {
    const service = await this.serviceRepository.findById(data.serviceId);
    if (!service) throw new Error("Serviço não encontrado.");
    if (!service.available)
      throw new Error("Este serviço não está disponível no momento.");

    // Remove carrinho anterior do cliente
    await this.cartRepository.deleteByCustomer(data.customerId);

    const expiresAt = new Date(Date.now() + CART_TTL_MINUTES * 60 * 1000);

    const cart = await this.cartRepository.create({
      customerId: data.customerId,
      guildId: data.guildId,
      panelId: data.panelId as any,
      item: {
        serviceId: service._id as any, // ✅ já é ObjectId puro
        name: service.name,
        emoji: service.emoji ?? "📦",
        priceType: service.priceType,
        fixedPrice: service.fixedPrice ?? undefined,
        minPrice: service.minPrice ?? undefined,
        maxPrice: service.maxPrice ?? undefined,
      },
      expiresAt,
    });

    Logger.info(
      `Carrinho criado: ${service.name} — cliente: ${data.customerId}`,
      LogCategory.PURCHASE,
      "CartService",
    );

    return cart;
  }

  public async findByCustomer(customerId: string): Promise<ICart | null> {
    return await this.cartRepository.findByCustomer(customerId);
  }

  public async findById(id: string): Promise<ICart | null> {
    return await this.cartRepository.findById(id);
  }

  public async setBriefing(
    cartId: string,
    briefing: { question: string; answer: string }[],
  ): Promise<ICart | null> {
    return await this.cartRepository.updateBriefing(cartId, briefing);
  }

  public async delete(cartId: string): Promise<void> {
    await this.cartRepository.delete(cartId);
  }
}
