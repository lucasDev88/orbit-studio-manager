import { Cart, ICart } from "../models/Cart";

export class CartRepository {
  public async create(data: Partial<ICart>): Promise<ICart> {
    return await Cart.create(data);
  }

  public async findByCustomer(customerId: string): Promise<ICart | null> {
    return await Cart.findOne({ customerId }).sort({ createdAt: -1 });
  }

  public async findById(id: string): Promise<ICart | null> {
    return await Cart.findById(id);
  }

  public async updateBriefing(
    id: string,
    briefing: { question: string; answer: string }[],
  ): Promise<ICart | null> {
    return await Cart.findByIdAndUpdate(id, { briefing }, { new: true });
  }

  public async delete(id: string): Promise<void> {
    await Cart.findByIdAndDelete(id);
  }

  public async deleteByCustomer(customerId: string): Promise<void> {
    await Cart.deleteMany({ customerId });
  }
}