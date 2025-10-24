// ============================================================================
// ANALYTICS SERVICE
// ============================================================================

import {
  ApiResponse,
  Database,
  driverAnalyticsQuerySchema,
  occupancyReportSchema,
  revenueReportSchema,
  routeAnalyticsQuerySchema,
} from "@josephboadi/transport-shared";

export class AnalyticsService {
  private prisma = Database.getInstance();

  // Route Analytics
  async getRouteAnalytics(data: any): Promise<ApiResponse> {
    try {
      const validatedData = routeAnalyticsQuerySchema.parse(data);

      const where: any = {};

      if (validatedData.routeId) {
        where.routeId = validatedData.routeId;
      }

      where.date = {
        gte: new Date(validatedData.dateFrom),
        lte: new Date(validatedData.dateTo),
      };

      const analytics = await this.prisma.routeAnalytics.findMany({
        where,
        include: {
          route: {
            select: {
              id: true,
              routeName: true,
              routeCode: true,
            },
          },
        },
        orderBy: [{ routeId: "asc" }, { date: "asc" }],
      } as any);

      // Group by specified period
      const groupedData = this.groupAnalyticsByPeriod(
        analytics,
        validatedData.groupBy
      );

      // Calculate summary statistics
      const summary = this.calculateRouteAnalyticsSummary(analytics);

      return {
        success: true,
        data: {
          analytics: groupedData,
          summary,
          period: validatedData.groupBy,
          dateRange: {
            from: validatedData.dateFrom,
            to: validatedData.dateTo,
          },
        },
      };
    } catch (error: any) {
      console.error("Get route analytics error:", error);
      return {
        success: false,
        error: {
          code: "GET_ROUTE_ANALYTICS_FAILED",
          message: "Failed to get route analytics",
        },
      };
    }
  }

  // Driver Analytics
  async getDriverAnalytics(data: any): Promise<ApiResponse> {
    try {
      const validatedData = driverAnalyticsQuerySchema.parse(data);

      const where: any = {};

      if (validatedData.driverId) {
        where.driverId = validatedData.driverId;
      }

      where.date = {
        gte: new Date(validatedData.dateFrom),
        lte: new Date(validatedData.dateTo),
      };

      const analytics = await this.prisma.driverAnalytics.findMany({
        where,
        include: {
          driver: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
        },
        orderBy: [{ driverId: "asc" }, { date: "asc" }],
      } as any);

      // Group by specified period
      const groupedData = this.groupAnalyticsByPeriod(
        analytics,
        validatedData.groupBy
      );

      // Calculate summary statistics
      const summary = this.calculateDriverAnalyticsSummary(analytics);

      return {
        success: true,
        data: {
          analytics: groupedData,
          summary,
          period: validatedData.groupBy,
          dateRange: {
            from: validatedData.dateFrom,
            to: validatedData.dateTo,
          },
        },
      };
    } catch (error: any) {
      console.error("Get driver analytics error:", error);
      return {
        success: false,
        error: {
          code: "GET_DRIVER_ANALYTICS_FAILED",
          message: "Failed to get driver analytics",
        },
      };
    }
  }

  // Revenue Reports
  async getRevenueReport(data: any): Promise<ApiResponse> {
    try {
      const validatedData = revenueReportSchema.parse(data);

      const dateFrom = new Date(validatedData.dateFrom);
      const dateTo = new Date(validatedData.dateTo);

      let revenueData: any[] = [];

      switch (validatedData.groupBy) {
        case "DAY":
          revenueData = await this.getRevenueByDay(
            dateFrom,
            dateTo,
            validatedData.routeId,
            validatedData.driverId
          );
          break;
        case "WEEK":
          revenueData = await this.getRevenueByWeek(
            dateFrom,
            dateTo,
            validatedData.routeId,
            validatedData.driverId
          );
          break;
        case "MONTH":
          revenueData = await this.getRevenueByMonth(
            dateFrom,
            dateTo,
            validatedData.routeId,
            validatedData.driverId
          );
          break;
        case "ROUTE":
          revenueData = await this.getRevenueByRoute(
            dateFrom,
            dateTo,
            validatedData.routeId,
            validatedData.driverId
          );
          break;
        case "DRIVER":
          revenueData = await this.getRevenueByDriver(
            dateFrom,
            dateTo,
            validatedData.routeId,
            validatedData.driverId
          );
          break;
      }

      // Calculate summary statistics
      const summary = this.calculateRevenueSummary(revenueData);

      return {
        success: true,
        data: {
          revenue: revenueData,
          summary,
          groupBy: validatedData.groupBy,
          dateRange: {
            from: validatedData.dateFrom,
            to: validatedData.dateTo,
          },
        },
      };
    } catch (error: any) {
      console.error("Get revenue report error:", error);
      return {
        success: false,
        error: {
          code: "GET_REVENUE_REPORT_FAILED",
          message: "Failed to get revenue report",
        },
      };
    }
  }

  // Occupancy Reports
  async getOccupancyReport(data: any): Promise<ApiResponse> {
    try {
      const validatedData = occupancyReportSchema.parse(data);

      const dateFrom = new Date(validatedData.dateFrom);
      const dateTo = new Date(validatedData.dateTo);

      const occupancyData = await this.prisma.$queryRaw`
        SELECT 
          r.id as route_id,
          r.route_name,
          r.route_code,
          r.max_capacity,
          AVG(ra.average_occupancy) as avg_occupancy,
          COUNT(t.id) as total_trips,
          SUM(t.passenger_count) as total_passengers,
          SUM(t.available_seats) as total_available_seats,
          AVG(ra.on_time_performance) as avg_on_time_performance
        FROM routes r
        LEFT JOIN trips t ON r.id = t.route_id 
          AND t.scheduled_date BETWEEN ${dateFrom} AND ${dateTo}
          AND t.status IN ('COMPLETED', 'CANCELLED')
        LEFT JOIN route_analytics ra ON r.id = ra.route_id 
          AND ra.date BETWEEN ${dateFrom} AND ${dateTo}
        WHERE r.is_active = true
        GROUP BY r.id, r.route_name, r.route_code, r.max_capacity
        ORDER BY avg_occupancy DESC NULLS LAST
      `;

      // Filter by threshold if provided
      let filteredData = occupancyData as any[];
      if (validatedData.threshold !== undefined) {
        filteredData = filteredData.filter(
          (item) =>
            item.avg_occupancy &&
            parseFloat(item.avg_occupancy) < validatedData.threshold!
        );
      }

      // Calculate summary statistics
      const summary = this.calculateOccupancySummary(filteredData);

      return {
        success: true,
        data: {
          occupancy: filteredData,
          summary,
          threshold: validatedData.threshold,
          dateRange: {
            from: validatedData.dateFrom,
            to: validatedData.dateTo,
          },
        },
      };
    } catch (error: any) {
      console.error("Get occupancy report error:", error);
      return {
        success: false,
        error: {
          code: "GET_OCCUPANCY_REPORT_FAILED",
          message: "Failed to get occupancy report",
        },
      };
    }
  }

  // Dashboard Analytics
  async getDashboardAnalytics(): Promise<ApiResponse> {
    try {
      const today = new Date();
      const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const thisYear = new Date(today.getFullYear(), 0, 1);

      const [
        totalUsers,
        activeUsers,
        totalDrivers,
        activeDrivers,
        totalRoutes,
        activeRoutes,
        totalTrips,
        completedTrips,
        totalBookings,
        completedBookings,
        totalRevenue,
        monthlyRevenue,
        todayTrips,
        todayBookings,
        todayRevenue,
      ] = await Promise.all([
        // Users
        this.prisma.user.count(),
        this.prisma.user.count({ where: { status: "ACTIVE" } }),

        // Drivers
        this.prisma.driver.count(),
        this.prisma.driver.count({ where: { status: "AVAILABLE" } }),

        // Routes
        this.prisma.route.count(),
        this.prisma.route.count({ where: { isActive: true } }),

        // Trips
        this.prisma.trip.count(),
        this.prisma.trip.count({ where: { status: "COMPLETED" } }),

        // Bookings
        this.prisma.booking.count(),
        this.prisma.booking.count({ where: { bookingStatus: "COMPLETED" } }),

        // Revenue
        this.prisma.payment.aggregate({
          where: { paymentStatus: "COMPLETED" },
          _sum: { netAmount: true },
        }),

        this.prisma.payment.aggregate({
          where: {
            paymentStatus: "COMPLETED",
            paidAt: { gte: thisMonth },
          },
          _sum: { netAmount: true },
        }),

        // Today's stats
        this.prisma.trip.count({
          where: { scheduledDate: today },
        }),

        this.prisma.booking.count({
          where: { createdAt: { gte: new Date(today.setHours(0, 0, 0, 0)) } },
        }),

        this.prisma.payment.aggregate({
          where: {
            paymentStatus: "COMPLETED",
            paidAt: { gte: new Date(today.setHours(0, 0, 0, 0)) },
          },
          _sum: { netAmount: true },
        }),
      ]);

      // Get recent activity
      const recentBookings = await this.prisma.booking.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
            },
          },
          trip: {
            select: {
              tripCode: true,
              scheduledDate: true,
            },
          },
        },
      });

      // Get top performing routes
      const topRoutes = await this.prisma.$queryRaw`
        SELECT 
          r.id,
          r."routeName",
          r."routeCode",
          COUNT(t.id) as trip_count,
          AVG(t."passengerCount") as avg_passengers,
          SUM(b.price) as total_revenue
        FROM routes r
        LEFT JOIN trips t ON r.id = t."routeId"
          AND t."scheduledDate" >= ${thisMonth}
          AND t.status = 'COMPLETED'
        LEFT JOIN bookings b ON t.id = b."tripId"
          AND b."bookingStatus" = 'COMPLETED'
        WHERE r."isActive" = true
        GROUP BY r.id, r."routeName", r."routeCode"
        HAVING COUNT(t.id) > 0
        ORDER BY total_revenue DESC NULLS LAST
        LIMIT 5
      `;

      console.log("totalUsers===============", totalUsers),
        console.log("activeUsers============", activeUsers),
        console.log("totalDrivers============", totalDrivers),
        console.log("activeDrivers============", activeDrivers),
        console.log("totalRoutes============", totalRoutes),
        console.log("activeRoutes============", activeRoutes),
        console.log("totalTrips============", totalTrips),
        console.log("completedTrips============", completedTrips),
        console.log("totalBookings============", totalBookings),
        console.log("completedBookings============", completedBookings);
      console.log("totalRevenue============", totalRevenue);
      console.log("monthlyRevenue============", monthlyRevenue);
      console.log("todayTrips============", todayTrips);
      console.log("todayBookings============", todayBookings);
      console.log("todayRevenue============", todayRevenue);

      return {
        success: true,
        data: {
          overview: {
            users: {
              total: totalUsers,
              active: activeUsers,
            },
            drivers: {
              total: totalDrivers,
              active: activeDrivers,
            },
            routes: {
              total: totalRoutes,
              active: activeRoutes,
            },
            trips: {
              total: totalTrips,
              completed: completedTrips,
              today: todayTrips,
            },
            bookings: {
              total: totalBookings,
              completed: completedBookings,
              today: todayBookings,
            },
            revenue: {
              total: totalRevenue._sum.netAmount || 0,
              monthly: monthlyRevenue._sum.netAmount || 0,
              today: todayRevenue._sum.netAmount || 0,
            },
          },
          recentActivity: recentBookings,
          topRoutes: topRoutes,
        },
      };
    } catch (error: any) {
      console.error("Get dashboard analytics error:", error);
      return {
        success: false,
        error: {
          code: "GET_DASHBOARD_ANALYTICS_FAILED",
          message: "Failed to get dashboard analytics",
        },
      };
    }
  }

  // Helper methods
  private groupAnalyticsByPeriod(analytics: any[], groupBy: string): any[] {
    switch (groupBy) {
      case "DAY":
        return analytics;
      case "WEEK":
        return this.groupByWeek(analytics);
      case "MONTH":
        return this.groupByMonth(analytics);
      default:
        return analytics;
    }
  }

  private groupByWeek(analytics: any[]): any[] {
    const grouped: Record<string, any[]> = {};

    analytics.forEach((item) => {
      const date = new Date(item.date);
      const weekStart = new Date(date.setDate(date.getDate() - date.getDay()));
      const weekKey = weekStart.toISOString().slice(0, 10);

      if (!grouped[weekKey]) {
        grouped[weekKey] = [];
      }
      grouped[weekKey].push(item);
    });

    return Object.keys(grouped).map((week) => ({
      period: week,
      ...this.aggregateAnalyticsData(grouped[week]),
    }));
  }

  private groupByMonth(analytics: any[]): any[] {
    const grouped: Record<string, any[]> = {};

    analytics.forEach((item) => {
      const monthKey = item.date.slice(0, 7); // YYYY-MM

      if (!grouped[monthKey]) {
        grouped[monthKey] = [];
      }
      grouped[monthKey].push(item);
    });

    return Object.keys(grouped).map((month) => ({
      period: month,
      ...this.aggregateAnalyticsData(grouped[month]),
    }));
  }

  private aggregateAnalyticsData(data: any[]): any {
    return {
      totalTrips: data.reduce((sum, item) => sum + (item.totalTrips || 0), 0),
      completedTrips: data.reduce(
        (sum, item) => sum + (item.completedTrips || 0),
        0
      ),
      cancelledTrips: data.reduce(
        (sum, item) => sum + (item.cancelledTrips || 0),
        0
      ),
      totalPassengers: data.reduce(
        (sum, item) => sum + (item.totalPassengers || 0),
        0
      ),
      totalRevenue: data.reduce(
        (sum, item) => sum + (item.totalRevenue || 0),
        0
      ),
      averageOccupancy:
        data.reduce((sum, item) => sum + (item.averageOccupancy || 0), 0) /
        data.length,
      onTimePerformance:
        data.reduce((sum, item) => sum + (item.onTimePerformance || 0), 0) /
        data.length,
    };
  }

  private calculateRouteAnalyticsSummary(analytics: any[]): any {
    const totalTrips = analytics.reduce(
      (sum, item) => sum + (item.totalTrips || 0),
      0
    );
    const completedTrips = analytics.reduce(
      (sum, item) => sum + (item.completedTrips || 0),
      0
    );
    const totalPassengers = analytics.reduce(
      (sum, item) => sum + (item.totalPassengers || 0),
      0
    );
    const totalRevenue = analytics.reduce(
      (sum, item) => sum + (item.totalRevenue || 0),
      0
    );

    return {
      totalTrips,
      completedTrips,
      cancelledTrips: totalTrips - completedTrips,
      completionRate: totalTrips > 0 ? (completedTrips / totalTrips) * 100 : 0,
      totalPassengers,
      totalRevenue,
      averageOccupancy:
        analytics.reduce((sum, item) => sum + (item.averageOccupancy || 0), 0) /
        analytics.length,
      onTimePerformance:
        analytics.reduce(
          (sum, item) => sum + (item.onTimePerformance || 0),
          0
        ) / analytics.length,
    };
  }

  private calculateDriverAnalyticsSummary(analytics: any[]): any {
    const totalTrips = analytics.reduce(
      (sum, item) => sum + (item.totalTrips || 0),
      0
    );
    const completedTrips = analytics.reduce(
      (sum, item) => sum + (item.completedTrips || 0),
      0
    );
    const totalPassengers = analytics.reduce(
      (sum, item) => sum + (item.totalPassengers || 0),
      0
    );
    const totalRevenue = analytics.reduce(
      (sum, item) => sum + (item.totalRevenue || 0),
      0
    );

    return {
      totalTrips,
      completedTrips,
      cancelledTrips: totalTrips - completedTrips,
      completionRate: totalTrips > 0 ? (completedTrips / totalTrips) * 100 : 0,
      totalPassengers,
      totalRevenue,
      averageRating:
        analytics.reduce((sum, item) => sum + (item.averageRating || 0), 0) /
        analytics.length,
      onTimePerformance:
        analytics.reduce(
          (sum, item) => sum + (item.onTimePerformance || 0),
          0
        ) / analytics.length,
    };
  }

  private async getRevenueByDay(
    dateFrom: Date,
    dateTo: Date,
    routeId?: string,
    driverId?: string
  ): Promise<any[]> {
    const whereConditions: any[] = [
      "p.payment_status = 'COMPLETED'",
      "p.paid_at >= $1",
      "p.paid_at <= $2",
    ];

    if (routeId) {
      whereConditions.push("t.route_id = $3");
    }

    if (driverId) {
      whereConditions.push("t.driver_id = $4");
    }

    const query = `
      SELECT 
        DATE(p.paid_at) as date,
        COUNT(p.id) as transaction_count,
        SUM(p.net_amount) as revenue,
        COUNT(DISTINCT b.user_id) as unique_customers
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      JOIN trips t ON b.trip_id = t.id
      WHERE ${whereConditions.join(" AND ")}
      GROUP BY DATE(p.paid_at)
      ORDER BY date ASC
    `;

    const params: any = [dateFrom, dateTo];
    if (routeId) params.push(routeId);
    if (driverId) params.push(driverId);

    return await this.prisma.$queryRawUnsafe(query, ...params);
  }

  private async getRevenueByWeek(
    dateFrom: Date,
    dateTo: Date,
    routeId?: string,
    driverId?: string
  ): Promise<any[]> {
    // Similar implementation for weekly revenue
    return this.getRevenueByDay(dateFrom, dateTo, routeId, driverId);
  }

  private async getRevenueByMonth(
    dateFrom: Date,
    dateTo: Date,
    routeId?: string,
    driverId?: string
  ): Promise<any[]> {
    // Similar implementation for monthly revenue
    return this.getRevenueByDay(dateFrom, dateTo, routeId, driverId);
  }

  private async getRevenueByRoute(
    dateFrom: Date,
    dateTo: Date,
    routeId?: string,
    driverId?: string
  ): Promise<any[]> {
    const whereConditions: any[] = [
      "p.payment_status = 'COMPLETED'",
      "p.paid_at >= $1",
      "p.paid_at <= $2",
    ];

    if (routeId) {
      whereConditions.push("t.route_id = $3");
    }

    if (driverId) {
      whereConditions.push("t.driver_id = $4");
    }

    const query = `
      SELECT 
        r.id as route_id,
        r.route_name,
        r.route_code,
        COUNT(p.id) as transaction_count,
        SUM(p.net_amount) as revenue,
        COUNT(DISTINCT b.user_id) as unique_customers,
        AVG(t.passenger_count) as avg_passengers_per_trip
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      JOIN trips t ON b.trip_id = t.id
      JOIN routes r ON t.route_id = r.id
      WHERE ${whereConditions.join(" AND ")}
      GROUP BY r.id, r.route_name, r.route_code
      ORDER BY revenue DESC
    `;

    const params: any = [dateFrom, dateTo];
    if (routeId) params.push(routeId);
    if (driverId) params.push(driverId);

    return await this.prisma.$queryRawUnsafe(query, ...params);
  }

  private async getRevenueByDriver(
    dateFrom: Date,
    dateTo: Date,
    routeId?: string,
    driverId?: string
  ): Promise<any[]> {
    const whereConditions: any[] = [
      "p.payment_status = 'COMPLETED'",
      "p.paid_at >= $1",
      "p.paid_at <= $2",
    ];

    if (routeId) {
      whereConditions.push("t.route_id = $3");
    }

    if (driverId) {
      whereConditions.push("t.driver_id = $4");
    }

    const query = `
      SELECT 
        d.id as driver_id,
        u.first_name,
        u.last_name,
        d.license_number,
        COUNT(p.id) as transaction_count,
        SUM(p.net_amount) as revenue,
        COUNT(DISTINCT b.user_id) as unique_customers,
        AVG(t.passenger_count) as avg_passengers_per_trip,
        d.rating as driver_rating
      FROM payments p
      JOIN bookings b ON p.booking_id = b.id
      JOIN trips t ON b.trip_id = t.id
      JOIN drivers d ON t.driver_id = d.id
      JOIN users u ON d.user_id = u.id
      WHERE ${whereConditions.join(" AND ")}
      GROUP BY d.id, u.first_name, u.last_name, d.license_number, d.rating
      ORDER BY revenue DESC
    `;

    const params: any = [dateFrom, dateTo];
    if (routeId) params.push(routeId);
    if (driverId) params.push(driverId);

    return await this.prisma.$queryRawUnsafe(query, ...params);
  }

  private calculateRevenueSummary(revenueData: any[]): any {
    const totalRevenue = revenueData.reduce(
      (sum, item) => sum + (item.revenue || 0),
      0
    );
    const totalTransactions = revenueData.reduce(
      (sum, item) => sum + (item.transaction_count || 0),
      0
    );
    const totalCustomers = revenueData.reduce(
      (sum, item) => sum + (item.unique_customers || 0),
      0
    );

    return {
      totalRevenue,
      totalTransactions,
      totalCustomers,
      averageTransactionValue:
        totalTransactions > 0 ? totalRevenue / totalTransactions : 0,
    };
  }

  private calculateOccupancySummary(occupancyData: any[]): any {
    const avgOccupancy =
      occupancyData.reduce(
        (sum, item) => sum + (parseFloat(item.avg_occupancy) || 0),
        0
      ) / occupancyData.length;
    const totalTrips = occupancyData.reduce(
      (sum, item) => sum + (parseInt(item.total_trips) || 0),
      0
    );
    const totalPassengers = occupancyData.reduce(
      (sum, item) => sum + (parseInt(item.total_passengers) || 0),
      0
    );
    const totalAvailableSeats = occupancyData.reduce(
      (sum, item) => sum + (parseInt(item.total_available_seats) || 0),
      0
    );

    return {
      averageOccupancy: avgOccupancy,
      totalTrips,
      totalPassengers,
      totalAvailableSeats,
      overallOccupancyRate:
        totalAvailableSeats > 0
          ? (totalPassengers / totalAvailableSeats) * 100
          : 0,
    };
  }
}

export default AnalyticsService;
