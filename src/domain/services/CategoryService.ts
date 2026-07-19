import { CategoryRepository } from "../repositories/CategoryRepository";
import { ICategory } from "../models/Category";
import { Logger, LogCategory } from "../../database/utils/Logger";

export class CategoryService {
  constructor(private readonly categoryRepository: CategoryRepository) {}

  public async create(data: {
    name: string;
    emoji?: string;
    color?: string;
    order?: number;
  }): Promise<ICategory> {
    const category = await this.categoryRepository.create(data);

    Logger.success(
      `Categoria criada: ${category.name}`,
      LogCategory.SYSTEM,
      "CategoryService",
    );

    return category;
  }

  public async findAll(): Promise<ICategory[]> {
    return await this.categoryRepository.findAll();
  }

  public async findActive(): Promise<ICategory[]> {
    return await this.categoryRepository.findActive();
  }

  public async findById(id: string): Promise<ICategory | null> {
    return await this.categoryRepository.findById(id);
  }

  public async update(
    id: string,
    data: Partial<
      Pick<ICategory, "name" | "emoji" | "color" | "order" | "active">
    >,
  ): Promise<ICategory | null> {
    const category = await this.categoryRepository.update(id, data);

    if (category) {
      Logger.info(
        `Categoria atualizada: ${category.name}`,
        LogCategory.SYSTEM,
        "CategoryService",
      );
    }

    return category;
  }

  public async delete(id: string): Promise<void> {
    await this.categoryRepository.delete(id);

    Logger.warn(
      `Categoria deletada: ${id}`,
      LogCategory.SYSTEM,
      "CategoryService",
    );
  }

  public async toggleStatus(id: string): Promise<ICategory | null> {
    const category = await this.categoryRepository.toggleStatus(id);

    if (category) {
      Logger.info(
        `Categoria ${category.active ? "ativada" : "desativada"}: ${category.name}`,
        LogCategory.SYSTEM,
        "CategoryService",
      );
    }

    return category;
  }
}
