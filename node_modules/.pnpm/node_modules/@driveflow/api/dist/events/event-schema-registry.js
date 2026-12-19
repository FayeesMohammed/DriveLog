import { FUTURE_PHASE_EVENT_CATALOG, PHASE1_EVENT_SCHEMAS, } from '@driveflow/contracts';
export class EventSchemaValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'EventSchemaValidationError';
    }
}
export class EventSchemaRegistry {
    schemas = new Map();
    constructor(preloadBuiltins = true) {
        if (preloadBuiltins) {
            for (const schema of [...PHASE1_EVENT_SCHEMAS, ...FUTURE_PHASE_EVENT_CATALOG]) {
                this.register(schema);
            }
        }
    }
    key(eventType, version) {
        return `${eventType}@v${version}`;
    }
    register(schema) {
        this.schemas.set(this.key(schema.eventType, schema.schemaVersion), schema);
    }
    getSchema(eventType, version = 1) {
        return this.schemas.get(this.key(eventType, version)) ?? null;
    }
    validate(eventType, version, payload) {
        const schema = this.getSchema(eventType, version);
        if (!schema) {
            throw new EventSchemaValidationError(`Unsupported event schema: ${eventType}@v${version}`);
        }
        for (const [field, rule] of Object.entries(schema.fields)) {
            const val = payload[field];
            if (rule.required && (val === undefined || val === null)) {
                throw new EventSchemaValidationError(`Missing required field '${field}' for ${eventType}@v${version}`);
            }
            if (val !== undefined && val !== null) {
                const actualType = Array.isArray(val) ? 'array' : typeof val;
                if (actualType !== rule.type) {
                    throw new EventSchemaValidationError(`Field '${field}' expected ${rule.type} but got ${actualType} for ${eventType}@v${version}`);
                }
            }
        }
    }
    listAll() {
        return [...this.schemas.values()];
    }
}
//# sourceMappingURL=event-schema-registry.js.map