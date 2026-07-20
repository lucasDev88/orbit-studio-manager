import { Delivery, IDelivery } from "../models/Delivery";

export class DeliveryRepository {
  public async create(data: Partial<IDelivery>): Promise<IDelivery> {
    return await Delivery.create(data);
  }

  public async findByOrder(orderId: string): Promise<IDelivery[]> {
    return await Delivery.find({ orderId }).sort({ version: -1 });
  }

  public async findLatestByOrder(orderId: string): Promise<IDelivery | null> {
    return await Delivery.findOne({ orderId }).sort({ version: -1 });
  }

  public async countByOrder(orderId: string): Promise<number> {
    return await Delivery.countDocuments({ orderId });
  }
}