import { CouponRepository } from "../repositories/CouponRepository";
import { ICoupon, DiscountType } from "../models/Coupon";
import { Logger, LogCategory } from "../../database/utils/Logger";

export interface CouponValidationResult {
  valid: boolean;
  coupon?: ICoupon;
  error?: string;
}

export class CouponService {
  constructor(private readonly couponRepository: CouponRepository) {}

  public async create(data: {
    code: string;
    discountType: DiscountType;
    discountValue: number;
    minOrderValue?: number;
    expiresAt?: string;
    maxUses?: number;
    userIds?: string[];
    roleIds?: string[];
  }): Promise<ICoupon> {
    const coupon = await this.couponRepository.create({
      code: data.code.toUpperCase(),
      discountType: data.discountType,
      discountValue: data.discountValue,
      minOrderValue: data.minOrderValue,
      expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
      maxUses: data.maxUses,
      userIds: data.userIds ?? [],
      roleIds: data.roleIds ?? [],
    });

    Logger.success(
      `Cupom criado: ${coupon.code} (${coupon.discountType} — ${coupon.discountValue})`,
      LogCategory.SYSTEM,
      "CouponService",
    );

    return coupon;
  }

  public async findAll(): Promise<ICoupon[]> {
    return await this.couponRepository.findAll();
  }

  public async findById(id: string): Promise<ICoupon | null> {
    return await this.couponRepository.findById(id);
  }

  public async findByCode(code: string): Promise<ICoupon | null> {
    return await this.couponRepository.findByCode(code);
  }

  public async update(
    id: string,
    data: Partial<ICoupon>,
  ): Promise<ICoupon | null> {
    const update: Partial<ICoupon> = { ...data };

    if (data.code) update.code = data.code.toUpperCase();
    if (data.expiresAt) update.expiresAt = new Date(data.expiresAt as any);

    const coupon = await this.couponRepository.update(id, update);

    if (coupon) {
      Logger.info(
        `Cupom atualizado: ${coupon.code}`,
        LogCategory.SYSTEM,
        "CouponService",
      );
    }

    return coupon;
  }

  public async delete(id: string): Promise<void> {
    const coupon = await this.couponRepository.findById(id);

    if (coupon) {
      await this.couponRepository.delete(id);

      Logger.warn(
        `Cupom deletado: ${coupon.code}`,
        LogCategory.SYSTEM,
        "CouponService",
      );
    }
  }

  public async toggleStatus(id: string): Promise<ICoupon | null> {
    const coupon = await this.couponRepository.findById(id);
    if (!coupon) return null;

    coupon.enabled = !coupon.enabled;
    await coupon.save();

    return coupon;
  }

  public async validate(
    code: string,
    userId?: string,
    userRoleIds?: string[],
    orderValue?: number,
  ): Promise<CouponValidationResult> {
    const coupon = await this.couponRepository.findByCode(code);

    if (!coupon) {
      return { valid: false, error: "Cupom não encontrado." };
    }

    if (!coupon.enabled) {
      return { valid: false, error: "Este cupom está desativado." };
    }

    if (coupon.expiresAt && new Date() > coupon.expiresAt) {
      return { valid: false, error: "Este cupom expirou." };
    }

    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return { valid: false, error: "Este cupom atingiu o limite de usos." };
    }

    if (coupon.userIds.length > 0 && userId) {
      if (!coupon.userIds.includes(userId)) {
        return { valid: false, error: "Este cupom não é válido para você." };
      }
    }

    if (coupon.roleIds.length > 0 && userRoleIds) {
      const hasRole = coupon.roleIds.some((r) => userRoleIds.includes(r));
      if (!hasRole) {
        return {
          valid: false,
          error: "Você não possui o cargo necessário para usar este cupom.",
        };
      }
    }

    if (coupon.minOrderValue && orderValue && orderValue < coupon.minOrderValue) {
      return {
        valid: false,
        error: `Valor mínimo do pedido: R$ ${coupon.minOrderValue.toFixed(2)}.`,
      };
    }

    if (coupon.discountType === DiscountType.PERCENTAGE && coupon.discountValue > 100) {
      return { valid: false, error: "Cupom inválido (desconto > 100%)." };
    }

    return { valid: true, coupon };
  }

  public async apply(
    code: string,
    userId?: string,
    userRoleIds?: string[],
    orderValue?: number,
  ): Promise<{ coupon: ICoupon; discount: number; finalValue: number }> {
    const result = await this.validate(code, userId, userRoleIds, orderValue);

    if (!result.valid || !result.coupon) {
      throw new Error(result.error ?? "Cupom inválido.");
    }

    const coupon = result.coupon;
    let discount = 0;

    if (coupon.discountType === DiscountType.PERCENTAGE) {
      discount = (orderValue ?? 0) * (coupon.discountValue / 100);
    } else {
      discount = coupon.discountValue;
    }

    const finalValue = Math.max(0, (orderValue ?? 0) - discount);

    await this.couponRepository.incrementUsed(coupon._id.toString());

    Logger.info(
      `Cupom aplicado: ${coupon.code} — desconto: R$ ${discount.toFixed(2)}`,
      LogCategory.PURCHASE,
      "CouponService",
    );

    return { coupon, discount, finalValue };
  }
}
