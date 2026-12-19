import { EventSchemaDefinition, IEventSchemaRegistry } from '@driveflow/contracts';
export declare class EventSchemaValidationError extends Error {
    constructor(message: string);
}
export declare class EventSchemaRegistry implements IEventSchemaRegistry {
    private readonly schemas;
    constructor(preloadBuiltins?: boolean);
    private key;
    register(schema: EventSchemaDefinition): void;
    getSchema(eventType: string, version?: number): EventSchemaDefinition | null;
    validate(eventType: string, version: number, payload: Record<string, unknown>): void;
    listAll(): readonly EventSchemaDefinition[];
}
//# sourceMappingURL=event-schema-registry.d.ts.map