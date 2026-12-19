import {
  EventSchemaDefinition,
  FUTURE_PHASE_EVENT_CATALOG,
  IEventSchemaRegistry,
  PHASE1_EVENT_SCHEMAS,
} from '@driveflow/contracts';

export class EventSchemaValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EventSchemaValidationError';
  }
}

export class EventSchemaRegistry implements IEventSchemaRegistry {
  private readonly schemas = new Map<string, EventSchemaDefinition>();

  constructor(preloadBuiltins: boolean = true) {
    if (preloadBuiltins) {
      for (const schema of [...PHASE1_EVENT_SCHEMAS, ...FUTURE_PHASE_EVENT_CATALOG]) {
        this.register(schema);
      }
    }
  }

  private key(eventType: string, version: number): string {
    return `${eventType}@v${version}`;
  }

  register(schema: EventSchemaDefinition): void {
    this.schemas.set(this.key(schema.eventType, schema.schemaVersion), schema);
  }

  getSchema(eventType: string, version: number = 1): EventSchemaDefinition | null {
    return this.schemas.get(this.key(eventType, version)) ?? null;
  }

  validate(
    eventType: string,
    version: number,
    payload: Record<string, unknown>,
  ): void {
    const schema = this.getSchema(eventType, version);
    if (!schema) {
      throw new EventSchemaValidationError(
        `Unsupported event schema: ${eventType}@v${version}`,
      );
    }

    for (const [field, rule] of Object.entries(schema.fields)) {
      const val = payload[field];
      if (rule.required && (val === undefined || val === null)) {
        throw new EventSchemaValidationError(
          `Missing required field '${field}' for ${eventType}@v${version}`,
        );
      }
      if (val !== undefined && val !== null) {
        const actualType = Array.isArray(val) ? 'array' : typeof val;
        if (actualType !== rule.type) {
          throw new EventSchemaValidationError(
            `Field '${field}' expected ${rule.type} but got ${actualType} for ${eventType}@v${version}`,
          );
        }
      }
    }
  }

  listAll(): readonly EventSchemaDefinition[] {
    return [...this.schemas.values()];
  }
}
