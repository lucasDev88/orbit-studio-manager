import { ICustomer } from "../models/Customer";

import { CustomerRepository } from "../repositories/CustomerRepository";

export class CustomerService {
  private readonly repository: CustomerRepository;

  public constructor() {
    this.repository = new CustomerRepository();
  }

  /**
   * Buscar ou criar cliente
   */
  public async getOrCreateCustomer(data: {
    discordId: string;

    username: string;

    avatar?: string;
  }): Promise<ICustomer> {
    return await this.repository.findOrCreate(data);
  }

  /**
   * Buscar cliente
   */
  public async getCustomer(discordId: string): Promise<ICustomer | null> {
    return await this.repository.findByDiscordId(discordId);
  }

  /**
   * Atualizar perfil
   */
  public async updateProfile(
    discordId: string,

    data: Partial<ICustomer>,
  ): Promise<ICustomer | null> {
    return await this.repository.updateProfile(
      discordId,

      data,
    );
  }

  /**
   * Registrar compra
   */
  public async registerPurchase(
    discordId: string,

    amount: number,
  ): Promise<ICustomer | null> {
    return await this.repository.addPurchase(
      discordId,

      amount,
    );
  }

  /**
   * Definir VIP
   */
  public async setVIP(
    discordId: string,

    status: boolean,
  ): Promise<ICustomer | null> {
    return await this.repository.setVIP(
      discordId,

      status,
    );
  }

  /**
   * Bloquear cliente
   */
  public async blockCustomer(
    discordId: string,

    reason: string,
  ): Promise<ICustomer | null> {
    return await this.repository.block(
      discordId,

      reason,
    );
  }

  /**
   * Desbloquear cliente
   */
  public async unblockCustomer(discordId: string): Promise<ICustomer | null> {
    return await this.repository.unblock(discordId);
  }

  /**
   * Ranking de clientes
   */
  public async getTopCustomers(limit: number = 10): Promise<ICustomer[]> {
    return await this.repository.topCustomers(limit);
  }

  /**
   * Verificar se cliente está bloqueado
   */
  public async isBlocked(discordId: string): Promise<boolean> {
    const customer = await this.getCustomer(discordId);

    if (!customer) return false;

    return customer.blocked;
  }

  public async findOrCreate(
    discordId: string,
    username?: string,
  ): Promise<ICustomer> {
    const existing = await this.repository.findByDiscordId(discordId);
    if (existing) return existing;

    return await this.repository.create({
      discordId,
      username: username ?? discordId,
    });
  }
}
