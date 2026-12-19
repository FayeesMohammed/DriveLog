import crypto from 'node:crypto';
import {
  BookingDisruptionDto,
  BookingDto,
  BookingStatus,
  BookingType,
  BookingWaitlistEntryDto,
  IAuditLogService,
  IIdempotencyService,
  IOutboxService,
  IPractisedVehicleHistoryPort,
  ISchedulerService,
  InstructorGenderPreference,
  PickupLocationSnapshotDto,
  PriorityClass,
  Provenance,
  SchoolOperationContext,
  SessionOutcomeCode,
  TransmissionType,
} from '@driveflow/contracts';
import { AuthorizationService } from '../authorization/authorization.service.js';
import { SchoolSettingsService } from '../phase3-settings/school-settings.service.js';
import { InstructorService } from '../phase7-instructors/instructor.service.js';
import { FleetService } from '../phase8-fleet/fleet.service.js';
import { PlatformStore } from '../platform/platform-admin.service.js';
import {
  assertSchoolContext,
  TenantAuthorizationError,
} from '../tenant/tenant-context.service.js';
import { EntitlementLedgerService } from './entitlement-ledger.service.js';

export class SchedulingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SchedulingError';
  }
}

export class SchedulingService {
  private readonly bookings = new Map<string, BookingDto>();
  private readonly waitlist: BookingWaitlistEntryDto[] = [];
  private readonly disruptions = new Map<string, BookingDisruptionDto>();

  constructor(
    private readonly platformStore: PlatformStore,
    private readonly authz: AuthorizationService,
    private readonly settings: SchoolSettingsService,
    private readonly instructorService: InstructorService,
    private readonly fleetService: FleetService,
    private readonly ledger: EntitlementLedgerService,
    private readonly practisedVehiclePort: IPractisedVehicleHistoryPort,
    private readonly scheduler: ISchedulerService,
    private readonly idempotency: IIdempotencyService,
    private readonly auditLog: IAuditLogService,
    private readonly outbox: IOutboxService,
  ) {}

  private validateBranch(schoolId: string, branchId: string): void {
    const b = this.platformStore.branches.get(branchId);
    if (!b || b.schoolId !== schoolId) {
      throw new TenantAuthorizationError(`Branch ${branchId} does not belong to school`);
    }
  }

  private assertNoOverlap(
    schoolId: string,
    startIso: string,
    endIso: string,
    instructorId: string | null,
    vehicleId: string | null,
    simulatorId: string | null,
    ignoreBookingId?: string,
  ): void {
    const s = new Date(startIso).getTime();
    const e = new Date(endIso).getTime();
    if (e <= s) throw new SchedulingError('Booking end time must be after start time');

    for (const b of this.bookings.values()) {
      if (b.schoolId !== schoolId || b.id === ignoreBookingId) continue;
      if (b.status === BookingStatus.CANCELLED || b.status === BookingStatus.DISRUPTED) continue;
      const bs = new Date(b.startAtUtc).getTime();
      const be = new Date(b.endAtUtc).getTime();
      if (!(e <= bs || s >= be)) {
        if (instructorId && b.instructorId === instructorId) {
          throw new SchedulingError('Instructor already has an overlapping booking');
        }
        if (vehicleId && b.vehicleId === vehicleId) {
          throw new SchedulingError('Vehicle already has an overlapping booking');
        }
        if (simulatorId && b.simulatorId === simulatorId) {
          throw new SchedulingError('Simulator already has an overlapping booking');
        }
      }
    }
  }

  async createBooking(
    ctx: SchoolOperationContext,
    params: {
      idempotencyKey: string;
      isSelfBooking?: boolean;
      branchId: string;
      bookingType: BookingType;
      studentId: string;
      grantId?: string | null;
      enrollmentId?: string | null;
      purchaseId?: string | null;
      trialRequestId?: string | null;
      officialTestId?: string | null;
      officialTestKind?: 'LL_THEORY' | 'DL_PRACTICAL';
      instructorId?: string | null;
      vehicleId?: string | null;
      simulatorId?: string | null;
      theoryTopicRef?: string | null;
      startAtUtc: string;
      endAtUtc: string;
      pickupLocation?: { label: string; address: string } | null;
      preferredInstructorGender?: InstructorGenderPreference;
      preferredTransmission?: TransmissionType;
    },
  ): Promise<BookingDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(
      ctx,
      params.isSelfBooking ? 'CAN_CREATE_SELF_BOOKINGS' : 'CAN_CREATE_BOOKINGS',
    );
    this.validateBranch(ctx.schoolId, params.branchId);

    const res = await this.idempotency.executeIdempotent({
      schoolId: ctx.schoolId,
      operation: 'phase9.createBooking',
      key: params.idempotencyKey,
      payload: params,
      handler: async () => {
        if (
          params.bookingType === BookingType.DL_TEST_VEHICLE_RESERVATION &&
          params.officialTestKind === 'LL_THEORY'
        ) {
          throw new SchedulingError(
            'LL online theory tests never reserve a vehicle or examiner',
          );
        }
        if (params.bookingType === BookingType.REFRESHER_LESSON && !params.purchaseId) {
          throw new SchedulingError(
            'REFRESHER_LESSON links to a standalone Purchase and never forces a course Enrollment',
          );
        }

        // Validate Phase 7 instructor availability contract
        if (params.instructorId) {
          const avail = this.instructorService.getAvailabilityForBooking(
            ctx.schoolId,
            params.instructorId,
            new Date(params.startAtUtc),
          );
          if (!avail || !avail.qualificationEligible) {
            throw new SchedulingError(
              'Instructor is unavailable or lacks verified mandatory qualifications',
            );
          }
          if (!avail.eligibleBranchIds.includes(params.branchId)) {
            throw new SchedulingError('Instructor is not assigned to the booking branch');
          }
        }

        // Prioritize "same car they practised in" for DL_TEST_VEHICLE_RESERVATION
        let chosenVehicleId = params.vehicleId ?? null;
        let isMostPractisedVehicle = false;
        if (params.bookingType === BookingType.DL_TEST_VEHICLE_RESERVATION) {
          const history =
            await this.practisedVehiclePort.getMostPractisedVehiclesForStudent({
              schoolId: ctx.schoolId,
              studentId: params.studentId,
            });
          if (!chosenVehicleId && history.length > 0) {
            chosenVehicleId = history[0].vehicleId;
          }
          if (chosenVehicleId && history.some((h) => h.vehicleId === chosenVehicleId)) {
            isMostPractisedVehicle = true;
          }
        }

        // Validate & reserve vehicle via Phase 8 (keeps status RESERVED, never IN_USE)
        if (chosenVehicleId) {
          this.fleetService.reserveVehicle(ctx.schoolId, chosenVehicleId);
        }

        this.assertNoOverlap(
          ctx.schoolId,
          params.startAtUtc,
          params.endAtUtc,
          params.instructorId ?? null,
          chosenVehicleId,
          params.simulatorId ?? null,
        );

        const bookingId = `bkg_${crypto.randomUUID()}`;

        if (params.grantId) {
          await this.ledger.reserveCredit(ctx, {
            grantId: params.grantId,
            bookingId,
            bookingAtUtc: params.startAtUtc,
          });
        }

        const bufferMins = this.settings.resolveSetting<number>(
          ctx.schoolId,
          'defaultPickupBufferMinutes',
          params.branchId,
        ).value;

        const now = new Date().toISOString();
        const booking: BookingDto = {
          id: bookingId,
          schoolId: ctx.schoolId,
          branchId: params.branchId,
          bookingType: params.bookingType,
          status: BookingStatus.CONFIRMED,
          studentId: params.studentId,
          enrollmentId: params.enrollmentId ?? null,
          purchaseId: params.purchaseId ?? null,
          trialRequestId: params.trialRequestId ?? null,
          officialTestId: params.officialTestId ?? null,
          instructorId: params.instructorId ?? null,
          vehicleId: chosenVehicleId,
          simulatorId: params.simulatorId ?? null,
          theoryTopicRef: params.theoryTopicRef ?? null,
          startAtUtc: new Date(params.startAtUtc).toISOString(),
          endAtUtc: new Date(params.endAtUtc).toISOString(),
          pickupSnapshot: params.pickupLocation
            ? {
                label: params.pickupLocation.label,
                address: params.pickupLocation.address,
                travelBufferMinutes: bufferMins ?? 15,
              }
            : null,
          preferredInstructorGender:
            params.preferredInstructorGender ?? InstructorGenderPreference.ANY,
          preferredTransmission: params.preferredTransmission ?? TransmissionType.ANY,
          isMostPractisedVehicle,
          seriesId: null,
          provenance: Provenance.NATIVE,
          migrationBatchId: null,
          createdAt: now,
          updatedAt: now,
        };
        this.bookings.set(bookingId, booking);

        // Schedule 24h day-before reminder via Phase 1 Scheduler
        const leadHours = this.settings.resolveSetting<number[]>(
          ctx.schoolId,
          'lessonReminderLeadHours',
          params.branchId,
        ).value ?? [24];
        const fireAtMs =
          new Date(booking.startAtUtc).getTime() - (leadHours[0] ?? 24) * 3600_000;
        await this.scheduler.scheduleReminder(ctx, {
          reminderKey: `booking:${booking.id}`,
          schoolId: ctx.schoolId,
          branchId: params.branchId,
          recipientRef: params.studentId,
          notificationType: 'LESSON_REMINDER',
          fireAt: new Date(Math.max(Date.now(), fireAtMs)).toISOString(),
          payloadRef: booking.id,
        });

        await this.outbox.enqueueInTransaction(null, {
          eventType: 'BOOKING_CONFIRMED',
          schemaVersion: 1,
          schoolId: ctx.schoolId,
          branchId: params.branchId,
          correlationId: ctx.correlationId,
          idempotencyKey: `bkg-conf-${bookingId}`,
          priority: PriorityClass.NORMAL,
          producer: 'scheduling-service',
          payload: {
            schoolId: ctx.schoolId,
            bookingId,
            studentId: params.studentId,
          },
        });

        return booking;
      },
    });

    return res.response;
  }

  /**
   * Cancels a booking, enforcing Phase 3 cancellationCutoffMinutes ->
   * CANCELLED_ON_TIME (release credit) vs CANCELLED_LATE (consume via outcome matrix),
   * and triggers waitlist offer using Phase 3 waitlistOfferWindowMinutes.
   */
  async cancelBooking(
    ctx: SchoolOperationContext,
    params: {
      bookingId: string;
      isSelfCancel?: boolean;
      nowUtc?: Date;
    },
  ): Promise<{ booking: BookingDto; offeredWaitlistEntry: BookingWaitlistEntryDto | null }> {
    assertSchoolContext(ctx);
    await this.authz.authorize(
      ctx,
      params.isSelfCancel ? 'CAN_MANAGE_OWN_BOOKINGS' : 'CAN_CANCEL_BOOKINGS',
    );

    const b = this.bookings.get(params.bookingId);
    if (!b || b.schoolId !== ctx.schoolId) {
      throw new TenantAuthorizationError('Booking not found in school');
    }

    const nowMs = (params.nowUtc ?? new Date()).getTime();
    const cutoffMins = this.settings.resolveSetting<number>(
      ctx.schoolId,
      'cancellationCutoffMinutes',
      b.branchId,
    ).value ?? 180;
    const minsBeforeStart = (new Date(b.startAtUtc).getTime() - nowMs) / 60_000;
    const isLate = minsBeforeStart < cutoffMins;

    await this.ledger.applyPhase10Outcome(
      ctx,
      b.id,
      isLate ? SessionOutcomeCode.CANCELLED_LATE : SessionOutcomeCode.CANCELLED_ON_TIME,
    );

    await this.scheduler.cancelReminder(ctx, { reminderKey: `booking:${b.id}` });

    const cancelled: BookingDto = {
      ...b,
      status: BookingStatus.CANCELLED,
      updatedAt: new Date(nowMs).toISOString(),
    };
    this.bookings.set(b.id, cancelled);

    // Offer released slot to waitlist in priority order
    const offerWindowMins = this.settings.resolveSetting<number>(
      ctx.schoolId,
      'waitlistOfferWindowMinutes',
      b.branchId,
    ).value ?? 30;

    const candidate = this.waitlist
      .filter(
        (w) =>
          w.schoolId === ctx.schoolId &&
          w.branchId === b.branchId &&
          w.status === 'WAITING' &&
          w.slotStartAtUtc === b.startAtUtc,
      )
      .sort((a, x) => a.priorityOrder - x.priorityOrder)[0] ?? null;

    if (candidate) {
      const idx = this.waitlist.findIndex((w) => w.id === candidate.id);
      const offered: BookingWaitlistEntryDto = {
        ...candidate,
        status: 'OFFERED',
        offerExpiresAtUtc: new Date(nowMs + offerWindowMins * 60_000).toISOString(),
      };
      this.waitlist[idx] = offered;

      await this.outbox.enqueueInTransaction(null, {
        eventType: 'WAITLIST_OFFER_CREATED',
        schemaVersion: 1,
        schoolId: ctx.schoolId,
        branchId: b.branchId,
        correlationId: ctx.correlationId,
        idempotencyKey: `wl-offer-${offered.id}`,
        priority: PriorityClass.NORMAL,
        producer: 'scheduling-service',
        payload: {
          schoolId: ctx.schoolId,
          waitlistEntryId: offered.id,
          studentId: offered.studentId,
        },
      });
      return { booking: cancelled, offeredWaitlistEntry: offered };
    }

    return { booking: cancelled, offeredWaitlistEntry: null };
  }

  async joinWaitlist(
    ctx: SchoolOperationContext,
    params: {
      branchId: string;
      bookingType: BookingType;
      studentId: string;
      slotStartAtUtc: string;
      slotEndAtUtc: string;
    },
  ): Promise<BookingWaitlistEntryDto> {
    assertSchoolContext(ctx);
    await this.authz.authorize(ctx, 'CAN_MANAGE_WAITLIST');
    const entry: BookingWaitlistEntryDto = {
      id: `wl_${crypto.randomUUID()}`,
      schoolId: ctx.schoolId,
      branchId: params.branchId,
      bookingType: params.bookingType,
      studentId: params.studentId,
      slotStartAtUtc: new Date(params.slotStartAtUtc).toISOString(),
      slotEndAtUtc: new Date(params.slotEndAtUtc).toISOString(),
      priorityOrder: this.waitlist.length + 1,
      status: 'WAITING',
      offerExpiresAtUtc: null,
    };
    this.waitlist.push(entry);
    return entry;
  }

  /**
   * Reacts to Phase 7 INSTRUCTOR_UNAVAILABLE_URGENT or Phase 8 VEHICLE_BREAKDOWN
   * by flagging every affected confirmed booking as DISRUPTED.
   */
  async flagDisruptedBookings(
    ctx: SchoolOperationContext,
    params: {
      triggerType: 'INSTRUCTOR_UNAVAILABLE' | 'VEHICLE_BREAKDOWN';
      resourceId: string;
      sourceEventId: string;
    },
  ): Promise<BookingDisruptionDto[]> {
    assertSchoolContext(ctx);
    const created: BookingDisruptionDto[] = [];

    for (const b of this.bookings.values()) {
      if (b.schoolId !== ctx.schoolId || b.status !== BookingStatus.CONFIRMED) continue;
      const affected =
        (params.triggerType === 'INSTRUCTOR_UNAVAILABLE' && b.instructorId === params.resourceId) ||
        (params.triggerType === 'VEHICLE_BREAKDOWN' && b.vehicleId === params.resourceId);

      if (!affected) continue;

      this.bookings.set(b.id, {
        ...b,
        status: BookingStatus.DISRUPTED,
        updatedAt: new Date().toISOString(),
      });

      const disruption: BookingDisruptionDto = {
        id: `dis_${crypto.randomUUID()}`,
        schoolId: ctx.schoolId,
        branchId: b.branchId,
        bookingId: b.id,
        triggerType: params.triggerType,
        sourceEventId: params.sourceEventId,
        status: 'OPEN',
        suggestedInstructorIds: [],
        suggestedVehicleIds: [],
        createdAt: new Date().toISOString(),
      };
      this.disruptions.set(disruption.id, disruption);
      created.push(disruption);

      await this.outbox.enqueueInTransaction(null, {
        eventType: 'BOOKING_DISRUPTED',
        schemaVersion: 1,
        schoolId: ctx.schoolId,
        branchId: b.branchId,
        correlationId: ctx.correlationId,
        idempotencyKey: `dis-${disruption.id}`,
        priority: PriorityClass.CRITICAL,
        producer: 'scheduling-service',
        payload: {
          schoolId: ctx.schoolId,
          bookingId: b.id,
          disruptionId: disruption.id,
        },
      });
    }

    return created;
  }

  getBooking(schoolId: string, bookingId: string): BookingDto | null {
    const b = this.bookings.get(bookingId);
    if (!b || b.schoolId !== schoolId) return null;
    return b;
  }
}
