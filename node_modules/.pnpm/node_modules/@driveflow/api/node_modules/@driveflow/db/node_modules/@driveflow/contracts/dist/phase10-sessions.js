export var SessionExecutionStatus;
(function (SessionExecutionStatus) {
    SessionExecutionStatus["READY"] = "READY";
    SessionExecutionStatus["IN_PROGRESS"] = "IN_PROGRESS";
    SessionExecutionStatus["PAUSED"] = "PAUSED";
    SessionExecutionStatus["INTERRUPTED"] = "INTERRUPTED";
    SessionExecutionStatus["COMPLETED"] = "COMPLETED";
    SessionExecutionStatus["CANCELLED"] = "CANCELLED";
    SessionExecutionStatus["NO_SHOW"] = "NO_SHOW";
    SessionExecutionStatus["REQUIRES_REVIEW"] = "REQUIRES_REVIEW";
})(SessionExecutionStatus || (SessionExecutionStatus = {}));
export var GroupAttendanceStatus;
(function (GroupAttendanceStatus) {
    GroupAttendanceStatus["PRESENT"] = "PRESENT";
    GroupAttendanceStatus["ABSENT"] = "ABSENT";
    GroupAttendanceStatus["LATE"] = "LATE";
    GroupAttendanceStatus["EXCUSED"] = "EXCUSED";
})(GroupAttendanceStatus || (GroupAttendanceStatus = {}));
export var SosCategory;
(function (SosCategory) {
    SosCategory["MEDICAL"] = "MEDICAL";
    SosCategory["ACCIDENT"] = "ACCIDENT";
    SosCategory["BREAKDOWN"] = "BREAKDOWN";
    SosCategory["PERSONAL_SAFETY"] = "PERSONAL_SAFETY";
    SosCategory["ROADSIDE_ASSISTANCE"] = "ROADSIDE_ASSISTANCE";
    SosCategory["OTHER"] = "OTHER";
})(SosCategory || (SosCategory = {}));
export var SosStatus;
(function (SosStatus) {
    SosStatus["CREATED"] = "CREATED";
    SosStatus["DISPATCH_PENDING"] = "DISPATCH_PENDING";
    SosStatus["ACKNOWLEDGED"] = "ACKNOWLEDGED";
    SosStatus["IN_PROGRESS"] = "IN_PROGRESS";
    SosStatus["RESOLVED"] = "RESOLVED";
    SosStatus["CLOSED"] = "CLOSED";
    SosStatus["FAILED_TO_DISPATCH"] = "FAILED_TO_DISPATCH";
})(SosStatus || (SosStatus = {}));
//# sourceMappingURL=phase10-sessions.js.map