import { Coupon, ICoupon } from "../models/Coupon";

export class CouponRepository {
  public async create(data: Partial<ICoupon>): Promise<ICoupon> {
    return await Coupon.create(data);
  }

  public async findAll(): Promise<ICoupon[]> {
    return await Coupon.find().sort({ createdAt: -1 });
  }

  public async findById(id: string): Promise<ICoupon | null> {
    return await Coupon.findById(id);
  }

  public async findByCode(code: string): Promise<ICoupon | null> {
    return await Coupon.findOne({ code: code.toUpperCase() });
  }

  public async update(id: string, data: Partial<ICoupon>): Promise<ICoupon | null> {
    return await Coupon.findByIdAndUpdate(id, data, { new: true });
  }

  public async delete(id: string): Promise<void> {
    await Coupon.findByIdAndDelete(id);
  }

  public async incrementUsed(id: string): Promise<ICoupon | null> {
    return await Coupon.findByIdAndUpdate(
      id,
      { $inc: { usedCount: 1 } },
      { new: true },
    );
  }
}
