import assert from "node:assert/strict";
import test from "node:test";
import { POSE_INDICES, PoseLandmark, PushUpDetector } from "../src/lib/cv/pushup-detector";

function makePose(elbowAngleDeg: number): PoseLandmark[] {
  const landmarks: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 0.95,
  }));

  // Straight plank body: shoulder (0.3, 0.5), hip (0.5, 0.5), ankle (0.7, 0.5)
  landmarks[POSE_INDICES.LEFT_SHOULDER] = { x: 0.3, y: 0.5, visibility: 0.95 };
  landmarks[POSE_INDICES.LEFT_HIP] = { x: 0.5, y: 0.5, visibility: 0.95 };
  landmarks[POSE_INDICES.LEFT_ANKLE] = { x: 0.7, y: 0.5, visibility: 0.95 };

  // Elbow at (0.3, 0.65), shoulder directly above at (0.3, 0.5)
  // Wrist placed at angle `elbowAngleDeg` relative to shoulder->elbow
  const rad = (elbowAngleDeg * Math.PI) / 180;
  const elbow = { x: 0.3, y: 0.65, visibility: 0.95 };
  const wrist = {
    x: elbow.x + 0.15 * Math.sin(rad),
    y: elbow.y - 0.15 * Math.cos(rad),
    visibility: 0.95,
  };

  landmarks[POSE_INDICES.LEFT_ELBOW] = elbow;
  landmarks[POSE_INDICES.LEFT_WRIST] = wrist;

  return landmarks;
}

test("counts a full valid push-up cycle through all 5 states", () => {
  const detector = new PushUpDetector();
  const angles = [170, 170, 130, 110, 82, 82, 120, 158, 168, 170];
  let t = 1000;
  let reps = 0;

  for (const ang of angles) {
    t += 200;
    const res = detector.processLandmarks(makePose(ang), t);
    if (res.completedRep) {
      reps = res.completedRep.repNumber;
    }
  }

  assert.equal(reps, 1);
});

test("rejects shallow half-rep that never reaches bottom position", () => {
  const detector = new PushUpDetector();
  const angles = [170, 130, 120, 125, 165, 170];
  let t = 1000;
  let completed = false;

  for (const ang of angles) {
    t += 200;
    const res = detector.processLandmarks(makePose(ang), t);
    if (res.completedRep) completed = true;
  }

  assert.equal(completed, false);
});
