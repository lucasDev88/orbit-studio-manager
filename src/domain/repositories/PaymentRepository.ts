import { IPayment, Payment, PaymentStatus } from "../models/Payment";

export class PaymentRepository {
  public async create(data: Partial<IPayment>): Promise<IPayment> {
    return await Payment.create(data);
  }

  public async findById(id: string): Promise<IPayment | null> {
    return await Payment.findById(id);
  }

  public async findByOrder(orderId: string): Promise<IPayment | null> {
    return await Payment.findOne({ orderId });
  }

  public async updateStatus(
    id: string,
    status: PaymentStatus,
    changedBy: string,
    note?: string,
  ): Promise<IPayment | null> {
    return await Payment.findByIdAndUpdate(
      id,
      {
        status,
        $push: {
          history: {
            status,
            changedBy,
            changedAt: new Date(),
            note,
          },
        },
      },
      { returnDocument: "after" },
    );
  }

  public async confirm(
    id: string,
    confirmedBy: string,
  ): Promise<IPayment | null> {
    return await Payment.findByIdAndUpdate(
      id,
      {
        status: PaymentStatus.CONFIRMED,
        confirmedBy,
        confirmedAt: new Date(),
        $push: {
          history: {
            status: PaymentStatus.CONFIRMED,
            changedBy: confirmedBy,
            changedAt: new Date(),
          },
        },
      },
      { returnDocument: "after" },
    );
  }
}