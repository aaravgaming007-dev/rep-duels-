import assert from "node:assert/strict";
import test from "node:test";
import { validateRepSubmission } from "../src/services/rep-validator";

const baseState = {
  acceptedReps: 0,
  lastAcceptedTimestampMs: 0,
  matchStartTimestampMs: 10000,
  matchDurationMs: 60000,
};

const validPayload = {
  matchId: "match-1",
  repNumber: 1,
  timestampMs: 12000,
  durationMs: 1100,
  minElbowAngle: 78,
  maxElbowAngle: 168,
  avgVisibility: 0.92,
  alignmentScore: 0.88,
  stateSequence: [
    "UP_POSITION",
    "DESCENDING",
    "BOTTOM_POSITION",
    "ASCENDING",
    "REP_COMPLETED",
  ] as const,
};

test("accepts a valid push-up repetition within match window", () => {
  const result = validateRepSubmission(validPayload, { ...baseState }, 12000);
  assert.equal(result.valid, true);
});

test("rejects repetition with insufficient elbow flexion depth", () => {
  const result = validateRepSubmission(
    { ...validPayload, minElbowAngle: 120 },
    { ...baseState },
    12000
  );
  assert.equal(result.valid, false);
  assert.match(result.reason ?? "", /flexion/i);
});

test("rejects repetition exceeding human cadence", () => {
  const result = validateRepSubmission(
    { ...validPayload, repNumber: 2 },
    { ...baseState, acceptedReps: 1, lastAcceptedTimestampMs: 12000 },
    12200
  );
  assert.equal(result.valid, false);
  assert.match(result.reason ?? "", /cadence/i);
});

test("rejects duplicate or out-of-order rep number", () => {
  const result = validateRepSubmission(
    { ...validPayload, repNumber: 3 },
    { ...baseState, acceptedReps: 1, lastAcceptedTimestampMs: 11000 },
    12500
  );
  assert.equal(result.valid, false);
  assert.match(result.reason ?? "", /Expected rep #2/i);
});

test("rejects incomplete state sequence", () => {
  const result = validateRepSubmission(
    { ...validPayload, stateSequence: ["UP_POSITION", "DESCENDING", "REP_COMPLETED"] },
    { ...baseState },
    12000
  );
  assert.equal(result.valid, false);
  assert.match(result.reason ?? "", /state transition/i);
});
