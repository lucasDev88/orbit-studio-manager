import { PaymentRequest, IPaymentRequest, PaymentRequestStatus } from "../models/PaymentRequest";

export class PaymentRequestRepository {
  public async create(data: Partial<IPaymentRequest>): Promise<IPaymentRequest> {
    return await PaymentRequest.create(data);
  }

  public async findById(id: string): Promise<IPaymentRequest | null> {
    return await PaymentRequest.findById(id);
  }

  public async findByOrder(orderId: string): Promise<IPaymentRequest | null> {
    return await PaymentRequest.findOne({ orderId });
  }

  public async findByTicket(ticketId: string): Promise<IPaymentRequest | null> {
    return await PaymentRequest.findOne({ ticketId });
  }

  public async findByGuild(guildId: string, status?: PaymentRequestStatus): Promise<IPaymentRequest[]> {
    const filter: Record<string, any> = { guildId };
    if (status) filter.status = status;
    return await PaymentRequest.find(filter).sort({ createdAt: -1 });
  }

  public async findPending(guildId: string): Promise<IPaymentRequest[]> {
    return await PaymentRequest.find({
      guildId,
      status: { $in: [PaymentRequestStatus.PENDING, PaymentRequestStatus.WAITING_CUSTOMER] },
    }).sort({ createdAt: -1 });
  }

  public async updateStatus(
    id: string,
    status: PaymentRequestStatus,
    changedBy: string,
    extra?: Record<string, any>,
    reason?: string,
  ): Promise<IPaymentRequest | null> {
    const update: Record<string, any> = {
      status,
      $push: {
        history: {
          status,
          changedBy,
          changedAt: new Date(),
          reason,
        },
      },
    };
    if (extra) {
      for (const [key, value] of Object.entries(extra)) {
        update[key] = value;
      }
    }
    return await PaymentRequest.findByIdAndUpdate(id, update, { returnDocument: "after" });
  }

  public async update(id: string, data: Partial<IPaymentRequest>): Promise<IPaymentRequest | null> {
    return await PaymentRequest.findByIdAndUpdate(id, data, { new: true });
  }
}
