import {
  ButtonStyle,
  MessageComponentInteraction,
  ModalSubmitInteraction,
} from "discord.js";
import { BaseView, ViewRenderResult } from "../../../../app/ui/BaseView";
import { ViewState } from "../../../../app/ui/StateManager";
import { Router } from "../../../../app/ui/Router";
import { ServiceService } from "../../../../domain/services/ServiceService";
import { QuestionType } from "../../../../domain/models/Service";

export class QuestionsEditorView extends BaseView {
  public readonly name = "questions_editor";

  constructor(
    factory: any,
    private readonly router: Router,
    private readonly serviceService: ServiceService,
  ) {
    super(factory);
  }

  public async onEnter(state: ViewState): Promise<ViewState> {
    const service = await this.serviceService.findById(state.data.editingServiceId);
    return { ...state, data: { ...state.data, editingService: service } };
  }

  public render(state: ViewState): ViewRenderResult {
    const { editingService } = state.data;
    const sid = state.data.sessionId;
    const questions = editingService?.questions ?? [];

    const description =
      questions.length === 0
        ? "Nenhuma pergunta cadastrada.\nClique em **Nova Pergunta** para adicionar."
        : questions
            .map(
              (q: any, i: number) =>
                `**${i + 1}.** ${q.text} ${q.required ? "\\*" : ""} _(${q.type})_`,
            )
            .join("\n");

    const embed = this.factory.embed({
      title: `❓ Perguntas — ${editingService?.name ?? ""}`,
      description,
      footer: `${questions.length}/5 pergunta(s) · * = obrigatória`,
    });

    const rows = [];

    rows.push(
      this.factory.row(
        this.factory.button({
          customId: `orbit:q_add:${sid}`,
          label: "Nova Pergunta",
          emoji: "➕",
          style: ButtonStyle.Success,
          disabled: questions.length >= 5,
        }),
        this.factory.button({
          customId: `orbit:back:${sid}`,
          label: "Voltar",
          emoji: "◀️",
          style: ButtonStyle.Secondary,
        }),
      ),
    );

    if (questions.length > 0) {
      rows.push(
        this.factory.row(
          this.factory.selectMenu({
            customId: `orbit:q_delete:${sid}`,
            placeholder: "Selecione uma pergunta para remover",
            options: questions.map((q: any, i: number) => ({
              label: `${i + 1}. ${q.text.substring(0, 80)}`,
              value: i.toString(),
              emoji: q.required ? "❗" : "❓",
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

    if (action === "q_add") {
      const modal = this.factory.modal({
        customId: `orbit:q_submit:${state.data.sessionId}`,
        title: "Nova Pergunta",
        fields: [
          {
            customId: "text",
            label: "Texto da pergunta",
            placeholder: "Ex: Qual o nome do projeto?",
            required: true,
            maxLength: 100,
          },
          {
            customId: "placeholder",
            label: "Placeholder (dica para o cliente)",
            placeholder: "Ex: Digite o nome aqui...",
            required: false,
            maxLength: 100,
          },
          {
            customId: "required",
            label: "Obrigatória? (sim/não)",
            placeholder: "sim",
            required: false,
            maxLength: 3,
          },
          {
            customId: "type",
            label: "Tipo: curto ou longo",
            placeholder: "curto",
            required: false,
            maxLength: 5,
          },
        ],
      });

      await interaction.showModal(modal);
      return null;
    }

    if (action === "q_delete") {
      const index = parseInt((interaction as any).values[0]);
      const updated = await this.serviceService.removeQuestion(
        state.data.editingServiceId,
        index,
      );

      return null
    }

    return null;
  }

  public async handleModalSubmit(
    interaction: ModalSubmitInteraction,
    state: ViewState,
  ): Promise<void> {
    const text = interaction.fields.getTextInputValue("text");
    const placeholder = interaction.fields.getTextInputValue("placeholder") || "";
    const requiredRaw = interaction.fields.getTextInputValue("required") || "sim";
    const typeRaw = interaction.fields.getTextInputValue("type") || "curto";

    const required = requiredRaw.toLowerCase() !== "não" && requiredRaw.toLowerCase() !== "nao";
    const type = typeRaw.toLowerCase() === "longo" ? QuestionType.LONG_TEXT : QuestionType.SHORT_TEXT;

    const updated = await this.serviceService.addQuestion(
      state.data.editingServiceId,
      { text, placeholder, required, type },
    );

    state.data.editingService = updated;

    const render = this.render(state);
    await interaction.deferUpdate();
    await interaction.editReply({ embeds: render.embeds, components: render.components });
  }
}