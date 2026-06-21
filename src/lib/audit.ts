import { db } from "@/lib/db";

export type AuditAction =
  | "create"
  | "update"
  | "delete"
  | "void"
  | "return"
  | "login"
  | "logout"
  | "shift_open"
  | "shift_close"
  | "stock_adjust"
  | "stock_transfer"
  | string;

export interface AuditInput {
  businessId: string;
  action: AuditAction;
  entity: string;
  entityId?: string | null;
  description: string;
  metadata?: Record<string, unknown>;
  userId?: string | null;
  userName?: string | null;
  ipAddress?: string | null;
}

/**
 * Record an audit log entry. Never throws — failures are swallowed so they
 * don't break the parent operation.
 */
export async function recordAudit(input: AuditInput): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        businessId: input.businessId,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        description: input.description,
        metadata: JSON.stringify(input.metadata ?? {}),
        userId: input.userId ?? null,
        userName: input.userName ?? null,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (error) {
    console.error("Failed to record audit log:", error);
  }
}
