import { Types } from "mongoose";
import { ServiceRepository } from "../repositories/ServiceRepository";
import { CategoryRepository } from "../repositories/CategoryRepository";
import { IService, PriceType, IServiceQuestion } from "../models/Service";
import { Logger, LogCategory } from "../../database/utils/Logger";

export class ServiceService {
  constructor(
    private readonly serviceRepository: ServiceRepository,
    private readonly categoryRepository: CategoryRepository,
  ) {}

  public async create(data: {
    name: string;
    categoryId: string;
    priceType: PriceType;
    fixedPrice?: number;
    minPrice?: number;
    maxPrice?: number;
    description?: string;
    emoji?: string;
    color?: string;
    banner?: string;
    thumbnail?: string;
    order?: number;
    featured?: boolean;
  }): Promise<IService> {
    const category = await this.categoryRepository.findById(data.categoryId);

    if (!category) {
      throw new Error(`Categoria não encontrada: ${data.categoryId}`);
    }

    this.validatePricing(data.priceType, data);

    const service = await this.serviceRepository.create({
      ...data,
      categoryId: new Types.ObjectId(data.categoryId)
    })

    Logger.success(
      `Serviço criado: ${service.name}`,
      LogCategory.SYSTEM,
      "ServiceService",
    );

    return service;
  }

  public async findAll(): Promise<IService[]> {
    return await this.serviceRepository.findAll();
  }

  public async findActive(): Promise<IService[]> {
    return await this.serviceRepository.findActive();
  }

  public async findById(id: string): Promise<IService | null> {
    return await this.serviceRepository.findById(id);
  }

  public async findByCategory(categoryId: string): Promise<IService[]> {
    return await this.serviceRepository.findByCategory(categoryId);
  }

  public async update(id: string, data: Partial<IService>): Promise<IService | null> {
    if (data.priceType) {
      this.validatePricing(data.priceType, data as any);
    }

    const service = await this.serviceRepository.update(id, data);

    if (service) {
      Logger.info(
        `Serviço atualizado: ${service.name}`,
        LogCategory.SYSTEM,
        "ServiceService",
      );
    }

    return service;
  }

  public async delete(id: string): Promise<void> {
    await this.serviceRepository.delete(id);
    Logger.warn(`Serviço deletado: ${id}`, LogCategory.SYSTEM, "ServiceService");
  }

  public async toggleStatus(id: string): Promise<IService | null> {
    return await this.serviceRepository.toggleStatus(id);
  }

  public async toggleAvailability(id: string): Promise<IService | null> {
    return await this.serviceRepository.toggleAvailability(id);
  }

  public async addQuestion(
    id: string,
    question: Omit<IServiceQuestion, "order">,
  ): Promise<IService | null> {
    const service = await this.serviceRepository.findById(id);
    if (!service) return null;

    const order = service.questions.length;
    service.questions.push({ ...question, order });
    await service.save();

    return service;
  }

  public async removeQuestion(id: string, questionIndex: number): Promise<IService | null> {
    const service = await this.serviceRepository.findById(id);
    if (!service) return null;

    service.questions.splice(questionIndex, 1);

    // Reordena os índices
    service.questions.forEach((q, i) => (q.order = i));
    await service.save();

    return service;
  }

  public async reorderQuestions(
    id: string,
    orderedIndexes: number[],
  ): Promise<IService | null> {
    const service = await this.serviceRepository.findById(id);
    if (!service) return null;

    const reordered = orderedIndexes.map((i) => service.questions[i]);
    reordered.forEach((q, i) => (q.order = i));
    service.questions = reordered;
    await service.save();

    return service;
  }

  private validatePricing(
    priceType: PriceType,
    data: { fixedPrice?: number; minPrice?: number; maxPrice?: number },
  ): void {
    if (priceType === PriceType.FIXED && !data.fixedPrice) {
      throw new Error("Preço fixo é obrigatório para serviços do tipo FIXED.");
    }

    if (priceType === PriceType.RANGE) {
      if (!data.minPrice || !data.maxPrice) {
        throw new Error("Faixa de preço (minPrice e maxPrice) é obrigatória para serviços do tipo RANGE.");
      }

      if (data.minPrice >= data.maxPrice) {
        throw new Error("minPrice deve ser menor que maxPrice.");
      }
    }
  }
}