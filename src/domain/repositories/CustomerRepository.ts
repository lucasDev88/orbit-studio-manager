import { Customer, ICustomer } from "../models/Customer";

export class CustomerRepository {
  /**
   * Criar cliente
   */
  public async create(data: Partial<ICustomer>): Promise<ICustomer> {
    const customer = await Customer.create(data);

    return customer;
  }

  /**
   * Buscar cliente pelo Discord ID
   */
  public async findByDiscordId(discordId: string): Promise<ICustomer | null> {
    return await Customer.findOne({ discordId });
  }

  /**
   * Buscar ou criar cliente
   */
  public async findOrCreate(data: {
    discordId: string;

    username: string;

    avatar?: string;
  }): Promise<ICustomer> {
    let customer = await this.findByDiscordId(data.discordId);

    if (customer) return customer;

    customer = await this.create(data);

    return customer;
  }

  /**
   * Atualizar dados básicos
   */
  public async updateProfile(
    discordId: string,

    data: Partial<ICustomer>,
  ): Promise<ICustomer | null> {
    return await Customer.findOneAndUpdate(
      {
        discordId,
      },

      data,

      {
        new: true,
      },
    );
  }

  /**
   * Registrar compra
   */
  public async addPurchase(
    discordId: string,

    amount: number,
  ): Promise<ICustomer | null> {
    const customer = await Customer.findOne({
      discordId,
    });

    if (!customer) return null;

    customer.totalOrders += 1;

    customer.totalSpent += amount;

    customer.lastPurchase = new Date();

    if (!customer.firstPurchase) {
      customer.firstPurchase = new Date();
    }

    await customer.save();

    return customer;
  }

  /**
   * Tornar VIP
   */
  public async setVIP(
    discordId: string,

    status: boolean,
  ): Promise<ICustomer | null> {
    return await Customer.findOneAndUpdate(
      {
        discordId,
      },

      {
        vip: status,
      },

      {
        new: true,
      },
    );
  }

  /**
   * Bloquear cliente
   */
  public async block(
    discordId: string,

    reason: string,
  ): Promise<ICustomer | null> {
    return await Customer.findOneAndUpdate(
      {
        discordId,
      },

      {
        blocked: true,

        blockReason: reason,
      },

      {
        new: true,
      },
    );
  }

  /**
   * Remover bloqueio
   */
  public async unblock(discordId: string): Promise<ICustomer | null> {
    return await Customer.findOneAndUpdate(
      {
        discordId,
      },

      {
        blocked: false,

        blockReason: null,
      },

      {
        new: true,
      },
    );
  }

  /**
   * Buscar maiores clientes
   */
  public async topCustomers(limit: number = 10): Promise<ICustomer[]> {
    return await Customer.find()

      .sort({
        totalSpent: -1,
      })

      .limit(limit);
  }
}
