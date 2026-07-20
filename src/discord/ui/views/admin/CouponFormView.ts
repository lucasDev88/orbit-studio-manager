import {
  ButtonStyle,
  MessageComponentInteraction,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { CouponService } from "../../../../domain/services/CouponService";
import { DiscountType } from "../../../../domain/models/Coupon";

export class CouponFormView extends BaseView {
  public readonly name = "coupon_form";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly couponService: CouponService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const { editingCouponId } = state.data;

    if (editingCouponId) {
      const coupon = await this.couponService.findById(editingCouponId);
      return { ...state, data: { ...state.data, editingCoupon: coupon } };
    }

    return { ...state, data: { ...state.data, editingCoupon: null } };
  }

  public render(state: ViewState): ViewRenderResult {
    const { editingCoupon } = state.data;
    const sid = state.data.sessionId;
    const isEditing = !!editingCoupon;

    const discountText =
      editingCoupon?.discountType === DiscountType.PERCENTAGE
        ? `${editingCoupon.discountValue}%`
        : editingCoupon
          ? `R$ ${editingCoupon.discountValue.toFixed(2)}`
          : "—";

    const embed = this.factory.embed({
      title: isEditing
        ? `🎟️ Cupom: ${editingCoupon.code}`
        : "➕ Novo Cupom",
      description: isEditing
        ? [
            `**Código:** \`${editingCoupon.code}\``,
            `**Desconto:** ${discountText}`,
            `**Valor Mínimo:** ${editingCoupon.minOrderValue ? `R$ ${editingCoupon.minOrderValue.toFixed(2)}` : "—"}`,
            `**Expira em:** ${editingCoupon.expiresAt ? new Date(editingCoupon.expiresAt).toLocaleDateString("pt-BR") : "—"}`,
            `**Usos:** ${editingCoupon.usedCount}/${editingCoupon.maxUses ?? "∞"}`,
            `**Status:** ${editingCoupon.enabled ? "✅ Ativo" : "❌ Inativo"}`,
            `**Usuários:** ${editingCoupon.userIds?.length ? editingCoupon.userIds.map((id: string) => `<@${id}>`).join(", ") : "Todos"}`,
            `**Cargos:** ${editingCoupon.roleIds?.length ? editingCoupon.roleIds.map((id: string) => `<@&${id}>`).join(", ") : "Todos"}`,
          ].join("\n")
        : "Clique em **Preencher Dados** para criar um novo cupom.",
      footer: isEditing ? `ID: ${editingCoupon._id}` : undefined,
    });

    const mainRow = this.factory.row(
      this.factory.button({
        customId: `orbit:coupon_form_open:${sid}`,
        label: isEditing ? "Editar Dados" : "Preencher Dados",
        emoji: "✏️",
        style: ButtonStyle.Primary,
      }),
      ...(isEditing
        ? [
            this.factory.button({
              customId: `orbit:coupon_toggle:${sid}`,
              label: editingCoupon.enabled ? "Desativar" : "Ativar",
              emoji: editingCoupon.enabled ? "❌" : "✅",
              style: editingCoupon.enabled
                ? ButtonStyle.Danger
                : ButtonStyle.Success,
            }),
            this.factory.button({
              customId: `orbit:coupon_delete:${sid}`,
              label: "Excluir",
              emoji: "🗑️",
              style: ButtonStyle.Danger,
            }),
          ]
        : []),
      this.factory.button({
        customId: `orbit:back:${sid}`,
        label: "Voltar",
        emoji: "◀️",
        style: ButtonStyle.Secondary,
      }),
    );

    return { embeds: [embed], components: [mainRow] };
  }

  public async handleAction(
    interaction: MessageComponentInteraction,
    state: ViewState,
  ): Promise<ViewState | null> {
    const parts = interaction.customId.split(":");
    const action = parts[1];
    const { editingCoupon } = state.data;

    if (action === "back") {
      await this.router.navigateBack(interaction, state.data.fullSessionId);
      return null;
    }

    if (action === "coupon_form_open") {
      const modal = this.factory.modal({
        customId: `orbit:coupon_form_submit:${state.data.sessionId}`,
        title: editingCoupon ? "Editar Cupom" : "Novo Cupom",
        fields: [
          {
            customId: "code",
            label: "Código do cupom",
            placeholder: "Ex: DESCONTO10",
            required: true,
            maxLength: 20,
            value: editingCoupon?.code ?? "",
          },
          {
            customId: "discountType",
            label: "Tipo: percentage ou fixed",
            placeholder: "percentage",
            required: true,
            maxLength: 10,
            value: editingCoupon?.discountType ?? "percentage",
          },
          {
            customId: "discountValue",
            label: "Valor do desconto",
            placeholder: "Ex: 10 (para 10% ou R$10)",
            required: true,
            maxLength: 10,
            value: editingCoupon?.discountValue?.toString() ?? "",
          },
          {
            customId: "expiresAt",
            label: "Data de expiração (AAAA-MM-DD)",
            placeholder: "Ex: 2026-12-31",
            required: false,
            maxLength: 10,
            value: editingCoupon?.expiresAt
              ? new Date(editingCoupon.expiresAt).toISOString().split("T")[0]
              : "",
          },
        ],
      });

      await interaction.showModal(modal);
      return null;
    }

    if (action === "coupon_toggle" && editingCoupon) {
      const updated = await this.couponService.toggleStatus(
        editingCoupon._id.toString(),
      );
      return { ...state, data: { ...state.data, editingCoupon: updated } };
    }

    if (action === "coupon_delete" && editingCoupon) {
      await this.couponService.delete(editingCoupon._id.toString());
      await this.router.navigateTo(
        interaction,
        state.data.fullSessionId,
        "coupons",
      );
      return null;
    }

    return null;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const code = interaction.fields.getTextInputValue("code");
    const discountTypeRaw =
      interaction.fields.getTextInputValue("discountType");
    const discountValue = parseFloat(
      interaction.fields.getTextInputValue("discountValue"),
    );
    const expiresAtRaw =
      interaction.fields.getTextInputValue("expiresAt") || undefined;

    const discountType =
      discountTypeRaw === "fixed" ? DiscountType.FIXED : DiscountType.PERCENTAGE;

    const { editingCoupon } = state.data;

    if (editingCoupon) {
      const updated = await this.couponService.update(
        editingCoupon._id.toString(),
        { code, discountType, discountValue, expiresAt: expiresAtRaw ? new Date(expiresAtRaw) : undefined },
      );
      state.data.editingCoupon = updated;
    } else {
      const created = await this.couponService.create({
        code,
        discountType,
        discountValue,
        expiresAt: expiresAtRaw,
      });

      state.data.editingCoupon = created;
      state.data.editingCouponId = created._id.toString();
    }

    const render = this.render(state);
    await interaction.deferUpdate();
    await interaction.editReply({
      embeds: render.embeds,
      components: render.components,
    });
  }
}
