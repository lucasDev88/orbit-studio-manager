import { IService, Service } from "../models/Service";
import { PriceType } from "../models/Service";
import { StockHistory, IStockHistory, StockAction } from "../models/StockHistory";
import { Types } from "mongoose";

export class ServiceRepository {
  public async create(data: Partial<IService>): Promise<IService> {
    return await Service.create(data);
  }

  public async findAll(): Promise<IService[]> {
    return await Service.find().sort({ order: 1 });
  }

  public async findActive(): Promise<IService[]> {
    return await Service.find({ active: true, available: true }).sort({ order: 1 });
  }

  public async findById(id: string): Promise<IService | null> {
    return await Service.findById(id).populate("categoryId");
  }

  public async findByCategory(categoryId: string): Promise<IService[]> {
    return await Service.find({ categoryId, active: true }).sort({ order: 1 });
  }

  public async findFeatured(): Promise<IService[]> {
    return await Service.find({ featured: true, active: true, available: true }).sort({ order: 1 });
  }

  public async update(id: string, data: Partial<IService>): Promise<IService | null> {
    return await Service.findByIdAndUpdate(id, data, { new: true });
  }

  public async delete(id: string): Promise<void> {
    await Service.findByIdAndDelete(id);
  }

  public async toggleStatus(id: string): Promise<IService | null> {
    const service = await Service.findById(id);
    if (!service) return null;
    service.active = !service.active;
    await service.save();
    return service;
  }

  public async toggleAvailability(id: string): Promise<IService | null> {
    const service = await Service.findById(id);
    if (!service) return null;
    service.available = !service.available;
    await service.save();
    return service;
  }

  public async reorder(id: string, order: number): Promise<IService | null> {
    return await Service.findByIdAndUpdate(id, { order }, { new: true });
  }

  public async updateStock(
    id: string,
    stockQuantity: number | null,
  ): Promise<IService | null> {
    return await Service.findByIdAndUpdate(id, { stockQuantity }, { new: true });
  }

  public async getLowStockProducts(threshold: number = 5): Promise<IService[]> {
    return await Service.find({
      stockQuantity: { $ne: null, $lte: threshold },
      active: true,
    }).sort({ stockQuantity: 1 });
  }

  public async getOutOfStockProducts(): Promise<IService[]> {
    return await Service.find({
      stockQuantity: 0,
      active: true,
    });
  }

  public async getStockStats(): Promise<{
    totalProducts: number;
    totalStockValue: number;
    lowStockCount: number;
    outOfStockCount: number;
  }> {
    const all = await Service.find({ active: true });
    let totalStockValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    for (const p of all) {
      if (p.stockQuantity !== null && p.stockQuantity !== undefined) {
        if (p.stockQuantity <= 0) {
          outOfStockCount++;
        } else if (p.stockQuantity <= 5) {
          lowStockCount++;
        }
        if (p.fixedPrice && p.stockQuantity > 0) {
          totalStockValue += p.fixedPrice * p.stockQuantity;
        }
      }
    }

    return {
      totalProducts: all.length,
      totalStockValue,
      lowStockCount,
      outOfStockCount,
    };
  }

  // ── Stock History ──

  public async addStockEntry(entry: {
    productId: string;
    action: StockAction;
    quantityChanged: number;
    previousQuantity: number | null;
    newQuantity: number | null;
    reason: string;
    changedBy: string;
  }): Promise<IStockHistory> {
    return await StockHistory.create({
      ...entry,
      productId: new Types.ObjectId(entry.productId),
    });
  }

  public async getStockHistory(
    productId: string,
    limit: number = 20,
  ): Promise<IStockHistory[]> {
    return await StockHistory.find({ productId })
      .sort({ createdAt: -1 })
      .limit(limit);
  }
}