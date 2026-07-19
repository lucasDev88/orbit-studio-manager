import { Category, ICategory } from "../models/Category";

export class CategoryRepository {
  public async create(data: Partial<ICategory>): Promise<ICategory> {
    return await Category.create(data);
  }

  public async findAll(): Promise<ICategory[]> {
    return await Category.find().sort({ order: 1 });
  }

  public async findActive(): Promise<ICategory[]> {
    return await Category.find({ active: true }).sort({ order: 1 });
  }

  public async findById(id: string): Promise<ICategory | null> {
    return await Category.findById(id);
  }

  public async update(id: string, data: Partial<ICategory>): Promise<ICategory | null> {
    return await Category.findByIdAndUpdate(id, data, { new: true });
  }

  public async delete(id: string): Promise<void> {
    await Category.findByIdAndDelete(id);
  }

  public async toggleStatus(id: string): Promise<ICategory | null> {
    const category = await Category.findById(id);
    if (!category) return null;
    category.active = !category.active;
    await category.save();
    return category;
  }
}