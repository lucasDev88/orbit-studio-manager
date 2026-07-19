import { PaymentRepository } from "../repositories/PaymentRepository";
import { OrderService } from "./OrderService";
import { ConfigService } from "./ConfigService";
import { IPayment, PaymentMethod, PaymentStatus } from "../models/Payment";
import { OrderStatus } from "../models/Order";
import { Logger, LogCategory } from "../../database/utils/Logger";

export class PaymentService {
  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly orderService: OrderService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Cria um pagamento PIX manual e retorna as instruções.
   */
  public async createPixManual(data: {
    orderId: string;
    guildId: string;
    customerId: string;
    amount: number;
  }): Promise<{ payment: IPayment; instructions: string }> {
    const config = await this.configService.getConfig(data.guildId);

    if (!config.pix?.key) {
      throw new Error("PIX não configurado. Configure em /orbit → Configurações.");
    }

    // Verifica se já existe pagamento pendente
    const existing = await this.paymentRepository.findByOrder(data.orderId);
    if (existing && existing.status === PaymentStatus.PENDING) {
      return {
        payment: existing,
        instructions: this.buildPixInstructions(config.pix, data.amount),
      };
    }

    const payment = await this.paymentRepository.create({
      orderId: data.orderId as any,
      guildId: data.guildId,
      customerId: data.customerId,
      method: PaymentMethod.PIX_MANUAL,
      amount: data.amount,
      status: PaymentStatus.PENDING,
      history: [
        {
          status: PaymentStatus.PENDING,
          changedBy: "system",
          changedAt: new Date(),
        },
      ],
    });

    Logger.info(
      `Pagamento PIX criado: ${payment._id} — pedido: ${data.orderId}`,
      LogCategory.PAYMENT,
      "PaymentService",
    );

    return {
      payment,
      instructions: this.buildPixInstructions(config.pix, data.amount),
    };
  }

  /**
   * Confirma pagamento manualmente pela equipe.
   */
  public async confirm(
    orderId: string,
    confirmedBy: string,
  ): Promise<IPayment | null> {
    const payment = await this.paymentRepository.findByOrder(orderId);
    if (!payment) throw new Error("Pagamento não encontrado.");

    const confirmed = await this.paymentRepository.confirm(
      payment._id.toString(),
      confirmedBy,
    );

    // Atualiza status do pedido
    await this.orderService.updateStatus(orderId, OrderStatus.PAYMENT_CONFIRMED);

    Logger.success(
      `Pagamento confirmado: ${payment._id} por ${confirmedBy}`,
      LogCategory.PAYMENT,
      "PaymentService",
    );

    return confirmed;
  }

  public async findByOrder(orderId: string): Promise<IPayment | null> {
    return await this.paymentRepository.findByOrder(orderId);
  }

  private buildPixInstructions(pix: any, amount: number): string {
    const typeLabels: Record<string, string> = {
      cpf: "CPF",
      email: "E-mail",
      phone: "Telefone",
      random: "Chave Aleatória",
    };

    return [
      `💰 **Valor:** R$ ${amount.toFixed(2)}`,
      `🏦 **Banco:** ${pix.bank}`,
      `👤 **Titular:** ${pix.holderName}`,
      `🔑 **Tipo de Chave:** ${typeLabels[pix.keyType] ?? pix.keyType}`,
      `📋 **Chave PIX:** \`${pix.key}\``,
    ].join("\n");
  }
}