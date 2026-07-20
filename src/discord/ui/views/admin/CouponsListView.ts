import { ButtonStyle, MessageComponentInteraction } from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { CouponService } from "../../../../domain/services/CouponService";
import { DiscountType } from "../../../../domain/models/Coupon";

export class CouponsListView extends BaseView {
  public readonly name = "coupons";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly couponService: CouponService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const coupons = await this.couponService.findAll();
    return { ...state, data: { ...state.data, coupons } };
  }

  public render(state: ViewState): ViewRenderResult {
    const coupons = state.data.coupons ?? [];
    const sid = state.data.sessionId;

    const description =
      coupons.length === 0
        ? "Nenhum cupom cadastrado.\nClique em **Novo Cupom** para criar um."
        : coupons
            .map((c: any) => {
              const discount =
                c.discountType === DiscountType.PERCENTAGE
                  ? `${c.discountValue}%`
                  : `R$ ${c.discountValue.toFixed(2)}`;
              const expiry = c.expiresAt
                ? ` — Exp: ${new Date(c.expiresAt).toLocaleDateString("pt-BR")}`
                : "";
              const usage = c.maxUses
                ? ` (${c.usedCount}/${c.maxUses})`
                : ` (${c.usedCount} usos)`;
              const status = c.enabled ? "✅" : "❌";
              return `${status} **${c.code}** — ${discount}${usage}${expiry}`;
            })
            .join("\n");

    const embed = this.factory.embed({
      title: "🎟️ Cupons",
      description,
      footer: `${coupons.length} cupom(ns) cadastrado(s)`,
    });

    const rows = [];

    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:coupon_create:${sid}`,
          label: "Novo Cupom",
          emoji: "➕",
          style: ButtonStyle.Success,
        }),
        this.factory.button({
          customId: `orbit:back:${sid}`,
          label: "Voltar",
          emoji: "◀️",
          style: ButtonStyle.Secondary,
        }),
      ),
    );

    if (coupons.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:coupon_select:${sid}`,
            placeholder: "Selecione um cupom para gerenciar",
            options: coupons.map((c: any) => ({
              label: c.code,
              value: c._id.toString(),
              emoji: c.enabled ? "✅" : "❌",
              description: c.discountType === DiscountType.PERCENTAGE
                ? `${c.discountValue}%`
                : `R$ ${c.discountValue.toFixed(2)}`,
            })),
          }),
        ),
      );
    }

    return { embeds: [embed], components: rows };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const action = parts[1];

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "coupon_create") {
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "coupon_form",
        { editingCouponId: null, editingCoupon: null },
      );
      return null;
    }

    if (action === "coupon_select") {
      const couponId = (interaction as any).values[0];
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "coupon_form",
        { editingCouponId: couponId },
      );
      return null;
    }

    return null;
  }
}
