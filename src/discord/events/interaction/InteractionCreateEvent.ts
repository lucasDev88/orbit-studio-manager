import { Events, MessageFlags } from "discord.js";
import { BaseEvent } from "../../../app/structures/BaseEvent";
import { InteractionHandler } from "../../../app/handlers/InteractionHandler";
import { CommandHandler } from "../../interactions/commands/CommandHandler";
import { OrbitClient } from "../../../app/OrbitClient";
import { Container } from "../../../app/container/Container";
import { Router } from "../../../app/ui/Router";
import { ViewManager } from "../../../app/ui/ViewManager";
import { StateManager } from "../../../app/ui/StateManager";

import { PanelSelectInteraction } from "../../interactions/selectMenus/PanelSelectInteraction";
import { BriefingSubmitInteraction } from "../../interactions/modals/BriefingSubmitInteraction";

import { TicketClaimInteraction } from "./TicketClaimInteraction";
import { TicketCloseInteraction } from "./TicketCloseInteraction";
import { TicketDeleteInteraction } from "./TicketDeleteInteraction";

import { InteractionHelper } from "../../../app/utils/InteractionHelper";
import { CartService } from "../../../domain/services/CartService";
import { ServiceService } from "../../../domain/services/ServiceService";
import { OrderService } from "../../../domain/services/OrderService";
import { TicketService } from "../../../domain/services/ticket/TicketService";

import { TicketManageInteraction } from "../../interactions/buttons/TicketManageInteraction";
import { TicketReopenInteraction } from "../../interactions/buttons/TicketReopenInteraction";
import { TicketTranscriptInteraction } from "../../interactions/buttons/TicketTranscriptInteraction";
import { TicketSetPriceInteraction } from "../../interactions/buttons/TicketSetPriceInteraction";
import { TicketArchiveInteraction } from "../../interactions/buttons/TicketArchiveInteraction";
import { TicketStatusSelectInteraction } from "../../interactions/selectMenus/TicketStatusSelectInteraction";
import { TicketPriceSubmitInteraction } from "../../interactions/modals/TicketPriceSubmitInteraction";
import { OrderRepository } from "../../../domain/repositories/OrderRepository";

import { TicketDeliverInteraction } from "../../interactions/buttons/TicketDeliverInteraction";
import { TicketRequestRevisionInteraction } from "../../interactions/buttons/TicketRequestRevisionInteraction";
import { TicketApproveDeliveryInteraction } from "../../interactions/buttons/TicketApproveDeliveryInteraction";
import { TicketDeliverSubmitInteraction } from "../../interactions/modals/TicketDeliverSubmitInteraction";
import { TicketRevisionSubmitInteraction } from "../../interactions/modals/TicketRevisionSubmitInteraction";

import { TicketRequestPaymentInteraction } from "../../interactions/buttons/TicketRequestPaymentInteraction";
import { TicketConfirmPaymentInteraction } from "../../interactions/buttons/TicketConfirmPaymentInteraction";

import { PaymentApprovalApproveInteraction } from "../../interactions/buttons/PaymentApprovalApproveInteraction";
import { PaymentApprovalRejectInteraction, PaymentApprovalRejectSubmitInteraction } from "../../interactions/buttons/PaymentApprovalRejectInteraction";
import { PaymentApprovalRevisionInteraction, PaymentApprovalRevisionSubmitInteraction } from "../../interactions/buttons/PaymentApprovalRevisionInteraction";
import { PaymentApprovalConfirmReceiptInteraction } from "../../interactions/buttons/PaymentApprovalConfirmReceiptInteraction";
import { PaymentApprovalSubmitInteraction, PaymentApprovalSubmitModalInteraction } from "../../interactions/buttons/PaymentApprovalSubmitInteraction";

export class InteractionCreateEvent extends BaseEvent<Events.InteractionCreate> {
  public once: boolean = false;
  public readonly name = Events.InteractionCreate;

  private readonly handler = new InteractionHandler();

  public async execute(interaction: any): Promise<void> {
    // Comandos de barra
    if (interaction.isChatInputCommand()) {
      const client = interaction.client as OrbitClient;
      await CommandHandler.execute(client, interaction);
      return;
    }

    // Botões — Orbit UI passa pelo Router, demais pelo InteractionHandler
    if (interaction.isButton()) {
      if (interaction.customId.startsWith("orbit:")) {
        const router = Container.resolve(Router);
        await router.dispatch(interaction);
        return;
      }

      if (interaction.customId === "ticket_claim") {
        await new TicketClaimInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "ticket_close") {
        await new TicketCloseInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "ticket_delete") {
        await new TicketDeleteInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "ticket_manage") {
        await new TicketManageInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "ticket_reopen") {
        await new TicketReopenInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "ticket_transcript") {
        await new TicketTranscriptInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "ticket_set_price") {
        await new TicketSetPriceInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "ticket_archive") {
        await new TicketArchiveInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "ticket_request_payment") {
        await new TicketRequestPaymentInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "ticket_confirm_payment") {
        await new TicketConfirmPaymentInteraction().execute(interaction);
        return;
      }
      if (interaction.customId === "ticket_deliver") {
        await new TicketDeliverInteraction().execute(interaction);
        return;
      }
  
      if (interaction.customId === "ticket_request_revision") {
        await new TicketRequestRevisionInteraction().execute(interaction);
        return;
      }
  
      if (interaction.customId === "ticket_approve_delivery") {
        await new TicketApproveDeliveryInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "payment_submit_approval") {
        await new PaymentApprovalSubmitInteraction().execute(interaction);
        return;
      }

      if (interaction.customId === "payment_confirm_receipt") {
        await new PaymentApprovalConfirmReceiptInteraction().execute(interaction);
        return;
      }

      if (interaction.customId.startsWith("payment_approve:")) {
        await new PaymentApprovalApproveInteraction().execute(interaction);
        return;
      }

      if (interaction.customId.startsWith("payment_reject:")) {
        await new PaymentApprovalRejectInteraction().execute(interaction);
        return;
      }

      if (interaction.customId.startsWith("payment_revision:")) {
        await new PaymentApprovalRevisionInteraction().execute(interaction);
        return;
      }
      
      const handler = this.handler.get(interaction.customId);
      if (handler) await handler.execute(interaction);
      return;
    }


    // Select Menus — mesma lógica
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId.startsWith("orbit:")) {
        const router = Container.resolve(Router);
        await router.dispatch(interaction);
        return;
      }

      // ✅ Painel público de vendas
      if (interaction.customId.startsWith("panel_select:")) {
        const cartService = Container.resolve(CartService);
        const serviceService = Container.resolve(ServiceService);
        await new PanelSelectInteraction(cartService, serviceService).execute(
          interaction,
        );
        return;
      }

      if (interaction.customId === "ticket_status_select") {
        await new TicketStatusSelectInteraction().execute(interaction);
        return;
      }

      const handler = this.handler.get(interaction.customId);
      if (handler) await handler.execute(interaction);
      return;
    }

    // Modais
    if (interaction.isModalSubmit()) {
      // Modais da Orbit UI
      if (interaction.customId.startsWith("orbit:")) {
        const parts = interaction.customId.split(":");
        const action = parts[1];
        const sid = parts[2];

        const stateManager = Container.resolve(StateManager);
        const viewManager = Container.resolve(ViewManager);

        const fullSessionId = stateManager.resolveFullSessionId(sid);
        if (!fullSessionId) {
          await interaction.reply({
            content: "⏱️ Sessão expirada.",
            flags: MessageFlags.Ephemeral,
          });
          return;
        }

        const state = stateManager.get(fullSessionId);
        if (!state) {
          await interaction.reply({
            content: "⏱️ Sessão expirada.",
            flags: MessageFlags.Ephemeral,
          });
          return;
        }

        const view = viewManager.resolve(state.currentView) as any;
        if (view.handleModalSubmit) {
          try {
            await view.handleModalSubmit(interaction, state);
          } catch (error) {
            await InteractionHelper.handleError(
              interaction,
              error,
              `${view.name ?? "Unknown"} Modal`,
            );
          }
        }
        return;
      }

      if (interaction.customId.startsWith("briefing_submit:")) {
        const cartService = Container.resolve(CartService);
        const orderService = Container.resolve(OrderService);
        const ticketService = Container.resolve(TicketService);
        const serviceService = Container.resolve(ServiceService);
        await new BriefingSubmitInteraction(
          cartService,
          orderService,
          ticketService,
          serviceService,
        ).execute(interaction);
        return;
      }

      if (interaction.customId.startsWith("ticket_price_submit:")) {
        await new TicketPriceSubmitInteraction().execute(interaction);
        return;
      }

      if (interaction.customId.startsWith("ticket_deliver_submit:")) {
        await new TicketDeliverSubmitInteraction().execute(interaction);
        return;
      }

      if (interaction.customId.startsWith("ticket_revision_submit:")) {
        await new TicketRevisionSubmitInteraction().execute(interaction);
        return;
      }

      if (interaction.customId.startsWith("payment_submit_approval_modal:")) {
        await new PaymentApprovalSubmitModalInteraction().execute(interaction);
        return;
      }

      if (interaction.customId.startsWith("payment_reject_submit:")) {
        await new PaymentApprovalRejectSubmitInteraction().execute(interaction);
        return;
      }

      if (interaction.customId.startsWith("payment_revision_submit:")) {
        await new PaymentApprovalRevisionSubmitInteraction().execute(interaction);
        return;
      }

      // Modais antigos
      const handler = this.handler.get(interaction.customId);
      if (handler) await handler.execute(interaction);
      return;
    }
  }
}
