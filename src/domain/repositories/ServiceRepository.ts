import { IService, Service } from "../models/Service";
import { PriceType } from "../models/Service";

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
}