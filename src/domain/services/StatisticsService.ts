import { Order } from "../models/Order";
import { Payment, PaymentStatus } from "../models/Payment";
import { Ticket, TicketStatus } from "../models/Ticket";
import { Customer } from "../models/Customer";
import { Service } from "../models/Service";
import { OrderStatus } from "../models/Order";

export interface PeriodStats {
  totalOrders: number;
  totalRevenue: number;
  averageTicket: number;
  completedOrders: number;
  cancelledOrders: number;
  periodStart: Date;
  periodEnd: Date;
}

export interface DashboardStats {
  period: PeriodStats;
  bestSellingServices: { name: string; count: number; revenue: number }[];
  returningCustomers: { count: number; percentage: number };
  activeCustomers: number;
  averageCompletionDays: number;
  ticketStats: {
    open: number;
    claimed: number;
    closed: number;
    archived: number;
  };
  paymentStats: {
    pending: number;
    confirmed: number;
    totalPendingValue: number;
    totalConfirmedValue: number;
  };
}

export class StatisticsService {
  public async getPeriodStats(
    guildId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<PeriodStats> {
    const match = {
      guildId,
      createdAt: { $gte: startDate, $lte: endDate },
    };

    const [result] = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: {
            $sum: {
              $cond: [
                { $in: ["$status", [OrderStatus.COMPLETED]] },
                { $ifNull: ["$price", 0] },
                0,
              ],
            },
          },
          completedOrders: {
            $sum: {
              $cond: [{ $eq: ["$status", OrderStatus.COMPLETED] }, 1, 0],
            },
          },
          cancelledOrders: {
            $sum: {
              $cond: [{ $eq: ["$status", OrderStatus.CANCELLED] }, 1, 0],
            },
          },
          totalPrice: { $sum: { $ifNull: ["$price", 0] } },
          countWithPrice: {
            $sum: {
              $cond: [{ $gt: ["$price", 0] }, 1, 0],
            },
          },
        },
      },
    ]);

    const totalOrders = result?.totalOrders ?? 0;
    const countWithPrice = result?.countWithPrice ?? 0;

    return {
      totalOrders,
      totalRevenue: result?.totalRevenue ?? 0,
      averageTicket:
        countWithPrice > 0
          ? (result?.totalPrice ?? 0) / countWithPrice
          : 0,
      completedOrders: result?.completedOrders ?? 0,
      cancelledOrders: result?.cancelledOrders ?? 0,
      periodStart: startDate,
      periodEnd: endDate,
    };
  }

  public async getBestSellingServices(
    guildId: string,
    limit: number = 10,
  ): Promise<{ name: string; count: number; revenue: number }[]> {
    const result = await Order.aggregate([
      { $match: { guildId } },
      {
        $group: {
          _id: "$serviceId",
          count: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                { $in: ["$status", [OrderStatus.COMPLETED]] },
                { $ifNull: ["$price", 0] },
                0,
              ],
            },
          },
        },
      },
      { $sort: { count: -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: "services",
          localField: "_id",
          foreignField: "_id",
          as: "service",
        },
      },
      { $unwind: { path: "$service", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          name: { $ifNull: ["$service.name", "Serviço removido"] },
          count: 1,
          revenue: { $round: ["$revenue", 2] },
        },
      },
    ]);

    return result;
  }

  public async getReturningCustomers(
    guildId: string,
  ): Promise<{ count: number; percentage: number }> {
    const [result] = await Order.aggregate([
      { $match: { guildId } },
      {
        $group: {
          _id: "$customerId",
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          returning: {
            $sum: { $cond: [{ $gt: ["$count", 1] }, 1, 0] },
          },
        },
      },
    ]);

    const total = result?.total ?? 0;
    const returning = result?.returning ?? 0;

    return {
      count: returning,
      percentage: total > 0 ? Math.round((returning / total) * 100) : 0,
    };
  }

  public async getActiveCustomers(guildId: string): Promise<number> {
    const result = await Customer.countDocuments({
      lastPurchase: { $ne: null },
      blocked: false,
    });

    return result;
  }

  public async getAverageCompletionDays(
    guildId: string,
  ): Promise<number> {
    const [result] = await Order.aggregate([
      {
        $match: {
          guildId,
          status: OrderStatus.COMPLETED,
        },
      },
      {
        $project: {
          days: {
            $divide: [
              { $subtract: ["$updatedAt", "$createdAt"] },
              1000 * 60 * 60 * 24,
            ],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgDays: { $avg: "$days" },
        },
      },
    ]);

    return result ? Math.round(result.avgDays * 10) / 10 : 0;
  }

  public async getTicketStats(guildId: string): Promise<{
    open: number;
    claimed: number;
    closed: number;
    archived: number;
  }> {
    const [result] = await Ticket.aggregate([
      { $match: { guildId } },
      {
        $group: {
          _id: null,
          open: {
            $sum: { $cond: [{ $eq: ["$status", TicketStatus.OPEN] }, 1, 0] },
          },
          claimed: {
            $sum: {
              $cond: [{ $eq: ["$status", TicketStatus.CLAIMED] }, 1, 0],
            },
          },
          closed: {
            $sum: {
              $cond: [{ $eq: ["$status", TicketStatus.CLOSED] }, 1, 0],
            },
          },
          archived: {
            $sum: {
              $cond: [{ $eq: ["$status", TicketStatus.ARCHIVED] }, 1, 0],
            },
          },
        },
      },
    ]);

    return {
      open: result?.open ?? 0,
      claimed: result?.claimed ?? 0,
      closed: result?.closed ?? 0,
      archived: result?.archived ?? 0,
    };
  }

  public async getPaymentStats(guildId: string): Promise<{
    pending: number;
    confirmed: number;
    totalPendingValue: number;
    totalConfirmedValue: number;
  }> {
    const [result] = await Payment.aggregate([
      { $match: { guildId } },
      {
        $group: {
          _id: null,
          pending: {
            $sum: {
              $cond: [{ $eq: ["$status", PaymentStatus.PENDING] }, 1, 0],
            },
          },
          confirmed: {
            $sum: {
              $cond: [{ $eq: ["$status", PaymentStatus.CONFIRMED] }, 1, 0],
            },
          },
          totalPendingValue: {
            $sum: {
              $cond: [
                { $eq: ["$status", PaymentStatus.PENDING] },
                "$amount",
                0,
              ],
            },
          },
          totalConfirmedValue: {
            $sum: {
              $cond: [
                { $eq: ["$status", PaymentStatus.CONFIRMED] },
                "$amount",
                0,
              ],
            },
          },
        },
      },
    ]);

    return {
      pending: result?.pending ?? 0,
      confirmed: result?.confirmed ?? 0,
      totalPendingValue: result?.totalPendingValue ?? 0,
      totalConfirmedValue: result?.totalConfirmedValue ?? 0,
    };
  }

  public async getDashboard(guildId: string): Promise<DashboardStats> {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      period,
      bestSellingServices,
      returningCustomers,
      activeCustomers,
      averageCompletionDays,
      ticketStats,
      paymentStats,
    ] = await Promise.all([
      this.getPeriodStats(guildId, thirtyDaysAgo, now),
      this.getBestSellingServices(guildId),
      this.getReturningCustomers(guildId),
      this.getActiveCustomers(guildId),
      this.getAverageCompletionDays(guildId),
      this.getTicketStats(guildId),
      this.getPaymentStats(guildId),
    ]);

    return {
      period,
      bestSellingServices,
      returningCustomers,
      activeCustomers,
      averageCompletionDays,
      ticketStats,
      paymentStats,
    };
  }
}
