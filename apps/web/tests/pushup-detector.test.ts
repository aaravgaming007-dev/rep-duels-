import assert from "node:assert/strict";
import test from "node:test";
import { POSE_INDICES, PoseLandmark, PushUpDetector } from "../src/lib/cv/pushup-detector";

function makePose(elbowAngleDeg: number, useKnee = false): PoseLandmark[] {
  const landmarks: PoseLandmark[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 0.95,
  }));

  landmarks[POSE_INDICES.LEFT_SHOULDER] = { x: 0.3, y: 0.5, visibility: 0.95 };
  landmarks[POSE_INDICES.LEFT_HIP] = { x: 0.5, y: 0.5, visibility: 0.95 };
  if (useKnee) {
    landmarks[POSE_INDICES.LEFT_KNEE] = { x: 0.7, y: 0.5, visibility: 0.95 };
    landmarks[POSE_INDICES.LEFT_ANKLE] = { x: 0.7, y: 0.3, visibility: 0.1 };
  } else {
    landmarks[POSE_INDICES.LEFT_ANKLE] = { x: 0.7, y: 0.5, visibility: 0.95 };
  }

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

test("counts a full valid normal push-up cycle through all 5 states", () => {
  const detector = new PushUpDetector("NORMAL");
  const angles = [170, 170, 130, 110, 82, 82, 120, 158, 168, 170];
  let t = 1000;
  let reps = 0;

  for (const ang of angles) {
    t += 200;
    const res = detector.processLandmarks(makePose(ang, false), t);
    if (res.completedRep) reps = res.completedRep.repNumber;
  }

  assert.equal(reps, 1);
});

test("counts a full valid knee push-up cycle using knee alignment", () => {
  const detector = new PushUpDetector("KNEE");
  const angles = [170, 170, 130, 110, 80, 80, 122, 158, 168, 170];
  let t = 1000;
  let reps = 0;

  for (const ang of angles) {
    t += 200;
    const res = detector.processLandmarks(makePose(ang, true), t);
    if (res.completedRep) reps = res.completedRep.repNumber;
  }

  assert.equal(reps, 1);
});

test("rejects shallow half-rep that never reaches bottom position", () => {
  const detector = new PushUpDetector("NORMAL");
  const angles = [170, 130, 120, 125, 165, 170];
  let t = 1000;
  let completed = false;

  for (const ang of angles) {
    t += 200;
    const res = detector.processLandmarks(makePose(ang, false), t);
    if (res.completedRep) completed = true;
  }

  assert.equal(completed, false);
});

test("counts 10 consecutive normal push-ups reliably", () => {
  const detector = new PushUpDetector("NORMAL");
  const singleRep = [165, 132, 105, 92, 118, 150, 165];
  let t = 1000;
  let reps = 0;

  for (let rep = 0; rep < 10; rep++) {
    for (const ang of singleRep) {
      t += 120;
      const res = detector.processLandmarks(makePose(ang, false), t);
      if (res.completedRep) reps = res.completedRep.repNumber;
    }
  }

  assert.equal(reps, 10);
});

test("counts 10 consecutive knee push-ups even with clipped lower body", () => {
  const detector = new PushUpDetector("KNEE");
  const singleRep = [160, 130, 108, 96, 122, 148, 160];
  let t = 1000;
  let reps = 0;
  let sawSoftWarning = false;

  for (let rep = 0; rep < 10; rep++) {
    for (const ang of singleRep) {
      t += 120;
      const pose = makePose(ang, true);
      pose[POSE_INDICES.LEFT_KNEE] = { x: 0.99, y: 0.5, visibility: 0.2 };
      const res = detector.processLandmarks(pose, t);
      if (res.framingIssue) sawSoftWarning = true;
      if (res.completedRep) reps = res.completedRep.repNumber;
    }
  }

  assert.equal(reps, 10);
  assert.equal(sawSoftWarning, true);
});
