import { EventProcessingStatus, PriorityClass } from './enums.js';
import { BranchContextRequirement } from './context.js';
export interface EventEnvelope<TPayload = Record<string, unknown>> {
    readonly eventId: string;
    readonly eventType: string;
    readonly schemaVersion: number;
    readonly schoolId: string | null;
    readonly branchId: string | null;
    readonly isPlatformEvent: boolean;
    readonly createdAt: string;
    readonly correlationId: string;
    readonly idempotencyKey: string;
    readonly priority: PriorityClass;
    readonly status: EventProcessingStatus;
    readonly retryCount: number;
    readonly nextRetryAt: string | null;
    readonly deadLetteredAt: string | null;
    readonly failureReason: string | null;
    readonly producer: string;
    readonly payload: TPayload;
}
export interface EventFieldRule {
    readonly type: 'string' | 'number' | 'boolean' | 'object' | 'array';
    readonly required: boolean;
}
export interface EventSchemaDefinition {
    readonly eventType: string;
    readonly schemaVersion: number;
    readonly owningPhase: string;
    readonly producer: string;
    readonly consumers: readonly string[];
    readonly priority: PriorityClass;
    readonly requiresSchoolContext: boolean;
    readonly branchContext: BranchContextRequirement;
    readonly deprecated: boolean;
    readonly deprecationNote?: string;
    readonly fields: Record<string, EventFieldRule>;
}
export interface ReminderSchedulePayload {
    readonly reminderKey: string;
    readonly schoolId: string;
    readonly branchId?: string | null;
    readonly recipientRef: string;
    readonly notificationType: string;
    readonly fireAt: string;
    readonly payloadRef: string;
}
export interface ReminderCancelPayload {
    readonly reminderKey: string;
}
export declare const PHASE1_EVENT_SCHEMAS: readonly EventSchemaDefinition[];
export declare const FUTURE_PHASE_EVENT_CATALOG: readonly EventSchemaDefinition[];
//# sourceMappingURL=events.d.ts.map