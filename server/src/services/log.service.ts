import { EventLogModel, LogCategory, LogSeverity } from "../models/event-log.model";
import { getSocketServer } from "../socket/registry";
import { SOCKET_EVENTS } from "../socket/events";

interface CreateLogInput {
  category: LogCategory;
  severity?: LogSeverity;
  message: string;
  intersectionId?: string;
  metadata?: Record<string, unknown>;
}

export const logService = {
  async createLog(input: CreateLogInput) {
    const log = await EventLogModel.create({
      category: input.category,
      severity: input.severity ?? "info",
      message: input.message,
      intersectionId: input.intersectionId,
      metadata: input.metadata,
    });

    try {
      const io = getSocketServer();
      io.emit(SOCKET_EVENTS.LOG_CREATED, {
        id: log.id,
        category: log.category,
        severity: log.severity,
        message: log.message,
        intersectionId: log.intersectionId,
        metadata: log.metadata,
        createdAt: log.createdAt,
      });
    } catch {
      // Socket server might not be initialized yet during tests.
    }

    return log;
  },

  async getLogs(filters: { category?: LogCategory; limit?: number } = {}) {
    const query: Record<string, unknown> = {};
    if (filters.category) {
      query.category = filters.category;
    }

    const limit = filters.limit ?? 50;

    const logs = await EventLogModel.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return logs.map((log) => ({
      id: String(log._id),
      category: log.category,
      severity: log.severity,
      message: log.message,
      intersectionId: log.intersectionId,
      metadata: log.metadata,
      createdAt: log.createdAt,
    }));
  },
};


