import { IOrder, Order, OrderStatus, IOrderHistory } from "../models/Order";

export class OrderRepository {
  public async create(data: Partial<IOrder>): Promise<IOrder> {
    return await Order.create(data);
  }

  public async findById(id: string): Promise<IOrder | null> {
    return await Order.findById(id).populate("serviceId");
  }

  public async findByCode(code: string): Promise<IOrder | null> {
    return await Order.findOne({ code }).populate("serviceId");
  }

  public async findByCustomer(customerId: string): Promise<IOrder[]> {
    return await Order.find({ customerId }).sort({ createdAt: -1 });
  }

  public async findByTicket(ticketChannelId: string): Promise<IOrder | null> {
    return await Order.findOne({ ticketChannelId });
  }

  public async findActive(guildId: string): Promise<IOrder[]> {
    return await Order.find({
      guildId,
      status: {
        $nin: [OrderStatus.COMPLETED, OrderStatus.CANCELLED, OrderStatus.ARCHIVED],
      },
    })
      .populate("serviceId")
      .sort({ createdAt: -1 });
  }

  public async findAll(guildId: string): Promise<IOrder[]> {
    return await Order.find({ guildId })
      .populate("serviceId")
      .sort({ createdAt: -1 });
  }

  public async updateStatus(
    id: string,
    status: OrderStatus,
    changedBy: string = "system",
    note?: string,
  ): Promise<IOrder | null> {
    return await Order.findByIdAndUpdate(
      id,
      {
        status,
        $push: {
          history: {
            status,
            changedBy,
            changedAt: new Date(),
            note: note ?? null,
          },
        },
      },
      { returnDocument: "after" },
    );
  }

  public async assign(id: string, userId: string): Promise<IOrder | null> {
    return await Order.findByIdAndUpdate(
      id,
      { assignedTo: userId },
      { returnDocument: "after" },
    );
  }

  public async update(id: string, data: Partial<IOrder>): Promise<IOrder | null> {
    return await Order.findByIdAndUpdate(id, data, { returnDocument: "after" });
  }
}