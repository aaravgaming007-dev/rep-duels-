import { PushUpState, RepSubmissionPayload } from "@repduel/shared";

export type PushUpType = "NORMAL" | "KNEE";

export interface PoseLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

// MediaPipe Pose Landmark indices
export const POSE_INDICES = {
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export interface FrameAnalysis {
  state: PushUpState;
  elbowAngle: number;
  alignmentScore: number;
  confidence: number;
  framingValid: boolean;
  framingIssue: string | null;
  repCount: number;
  pushupType: PushUpType;
  completedRep: Omit<RepSubmissionPayload, "matchId"> | null;
}

export function calculateAngle(a: PoseLandmark, b: PoseLandmark, c: PoseLandmark): number {
  const abX = a.x - b.x;
  const abY = a.y - b.y;
  const cbX = c.x - b.x;
  const cbY = c.y - b.y;

  const dot = abX * cbX + abY * cbY;
  const magAB = Math.hypot(abX, abY);
  const magCB = Math.hypot(cbX, cbY);

  if (magAB === 0 || magCB === 0) return 180;
  const cos = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return (Math.acos(cos) * 180) / Math.PI;
}

export function calculateAlignmentScore(
  shoulder: PoseLandmark,
  hip: PoseLandmark,
  lowerPivot: PoseLandmark
): number {
  const bodyAngle = calculateAngle(shoulder, hip, lowerPivot);
  // Straight plank/knee-plank is ~180 deg. Allow down to ~138 deg before penalizing.
  const deviation = Math.abs(180 - bodyAngle);
  return Math.max(0, Math.min(1, 1 - deviation / 65));
}

export class PushUpDetector {
  private pushupType: PushUpType;
  private state: PushUpState = "UP_POSITION";
  private smoothedAngle = 170;
  private repCount = 0;
  private lastRepTimestamp = 0;
  private repStartTimestamp = 0;
  private minElbowAngleInRep = 180;
  private maxElbowAngleInRep = 0;
  private alignmentSamples: number[] = [];
  private visibilitySamples: number[] = [];
  private stateSequence: PushUpState[] = ["UP_POSITION"];

  private readonly alpha = 0.45;
  private readonly upThreshold = 152;
  private readonly descendingThreshold = 138;
  private readonly bottomThreshold = 98;
  private readonly ascendingThreshold = 112;
  private readonly minRepIntervalMs = 450;

  constructor(pushupType: PushUpType = "NORMAL") {
    this.pushupType = pushupType;
  }

  public setPushUpType(type: PushUpType): void {
    this.pushupType = type;
  }

  public getPushUpType(): PushUpType {
    return this.pushupType;
  }

  public reset(): void {
    this.state = "UP_POSITION";
    this.smoothedAngle = 170;
    this.repCount = 0;
    this.lastRepTimestamp = 0;
    this.repStartTimestamp = 0;
    this.minElbowAngleInRep = 180;
    this.maxElbowAngleInRep = 0;
    this.alignmentSamples = [];
    this.visibilitySamples = [];
    this.stateSequence = ["UP_POSITION"];
  }

  public processLandmarks(landmarks: PoseLandmark[], nowMs: number = Date.now()): FrameAnalysis {
    if (!landmarks || landmarks.length < 29) {
      return {
        state: this.state,
        elbowAngle: this.smoothedAngle,
        alignmentScore: 0,
        confidence: 0,
        framingValid: false,
        framingIssue: "No full body detected in frame",
        repCount: this.repCount,
        pushupType: this.pushupType,
        completedRep: null,
      };
    }

    const useKnee = this.pushupType === "KNEE";

    const leftSide = {
      shoulder: landmarks[POSE_INDICES.LEFT_SHOULDER],
      elbow: landmarks[POSE_INDICES.LEFT_ELBOW],
      wrist: landmarks[POSE_INDICES.LEFT_WRIST],
      hip: landmarks[POSE_INDICES.LEFT_HIP],
      lower: useKnee ? landmarks[POSE_INDICES.LEFT_KNEE] : landmarks[POSE_INDICES.LEFT_ANKLE],
    };

    const rightSide = {
      shoulder: landmarks[POSE_INDICES.RIGHT_SHOULDER],
      elbow: landmarks[POSE_INDICES.RIGHT_ELBOW],
      wrist: landmarks[POSE_INDICES.RIGHT_WRIST],
      hip: landmarks[POSE_INDICES.RIGHT_HIP],
      lower: useKnee ? landmarks[POSE_INDICES.RIGHT_KNEE] : landmarks[POSE_INDICES.RIGHT_ANKLE],
    };

    const leftVis =
      ((leftSide.shoulder.visibility ?? 0) +
        (leftSide.elbow.visibility ?? 0) +
        (leftSide.wrist.visibility ?? 0) +
        (leftSide.hip.visibility ?? 0) +
        (leftSide.lower.visibility ?? 0)) /
      5;

    const rightVis =
      ((rightSide.shoulder.visibility ?? 0) +
        (rightSide.elbow.visibility ?? 0) +
        (rightSide.wrist.visibility ?? 0) +
        (rightSide.hip.visibility ?? 0) +
        (rightSide.lower.visibility ?? 0)) /
      5;

    const side = leftVis >= rightVis ? leftSide : rightSide;
    const confidence = Math.max(leftVis, rightVis);

    if (confidence < 0.45) {
      return {
        state: this.state,
        elbowAngle: this.smoothedAngle,
        alignmentScore: 0,
        confidence,
        framingValid: false,
        framingIssue: useKnee
          ? "Step back so shoulder, elbow, wrist, hip & knee are visible"
          : "Step back so shoulder, elbow, wrist, hip & ankle are visible",
        repCount: this.repCount,
        pushupType: this.pushupType,
        completedRep: null,
      };
    }

    const keyPoints = [side.shoulder, side.elbow, side.wrist, side.hip, side.lower];
    const outOfBounds = keyPoints.some(
      (pt) => pt.x < 0.02 || pt.x > 0.98 || pt.y < 0.02 || pt.y > 0.98
    );
    if (outOfBounds) {
      return {
        state: this.state,
        elbowAngle: this.smoothedAngle,
        alignmentScore: 0,
        confidence,
        framingValid: false,
        framingIssue: "Body too close to frame edge — adjust camera angle",
        repCount: this.repCount,
        pushupType: this.pushupType,
        completedRep: null,
      };
    }

    const rawAngle = calculateAngle(side.shoulder, side.elbow, side.wrist);
    this.smoothedAngle = this.alpha * rawAngle + (1 - this.alpha) * this.smoothedAngle;
    const angle = this.smoothedAngle;

    const alignmentScore = calculateAlignmentScore(side.shoulder, side.hip, side.lower);
    if (alignmentScore < 0.5) {
      return {
        state: this.state,
        elbowAngle: angle,
        alignmentScore,
        confidence,
        framingValid: false,
        framingIssue: useKnee
          ? "Keep torso straight from shoulders to knees"
          : "Maintain straight plank alignment (avoid hip sag)",
        repCount: this.repCount,
        pushupType: this.pushupType,
        completedRep: null,
      };
    }

    let completedRep: Omit<RepSubmissionPayload, "matchId"> | null = null;

    if (this.state === "REP_COMPLETED") {
      this.state = "UP_POSITION";
      this.stateSequence = ["UP_POSITION"];
    }

    switch (this.state) {
      case "UP_POSITION": {
        this.maxElbowAngleInRep = Math.max(this.maxElbowAngleInRep, angle);
        if (angle <= this.descendingThreshold) {
          this.state = "DESCENDING";
          this.repStartTimestamp = nowMs;
          this.minElbowAngleInRep = angle;
          this.maxElbowAngleInRep = Math.max(this.maxElbowAngleInRep, this.upThreshold);
          this.alignmentSamples = [alignmentScore];
          this.visibilitySamples = [confidence];
          this.stateSequence.push("DESCENDING");
        }
        break;
      }

      case "DESCENDING": {
        this.minElbowAngleInRep = Math.min(this.minElbowAngleInRep, angle);
        this.alignmentSamples.push(alignmentScore);
        this.visibilitySamples.push(confidence);

        if (angle <= this.bottomThreshold) {
          this.state = "BOTTOM_POSITION";
          this.stateSequence.push("BOTTOM_POSITION");
        } else if (angle >= this.upThreshold) {
          this.state = "UP_POSITION";
          this.stateSequence = ["UP_POSITION"];
        }
        break;
      }

      case "BOTTOM_POSITION": {
        this.minElbowAngleInRep = Math.min(this.minElbowAngleInRep, angle);
        this.alignmentSamples.push(alignmentScore);
        this.visibilitySamples.push(confidence);

        if (angle >= this.ascendingThreshold) {
          this.state = "ASCENDING";
          this.stateSequence.push("ASCENDING");
        }
        break;
      }

      case "ASCENDING": {
        this.maxElbowAngleInRep = Math.max(this.maxElbowAngleInRep, angle);
        this.alignmentSamples.push(alignmentScore);
        this.visibilitySamples.push(confidence);

        if (angle >= this.upThreshold) {
          const sinceLast = nowMs - this.lastRepTimestamp;
          const durationMs = Math.max(350, nowMs - this.repStartTimestamp);
          const rom = this.maxElbowAngleInRep - this.minElbowAngleInRep;

          if (sinceLast >= this.minRepIntervalMs && rom >= 48) {
            this.state = "REP_COMPLETED";
            this.stateSequence.push("REP_COMPLETED");
            this.repCount += 1;
            this.lastRepTimestamp = nowMs;

            const avgVisibility =
              this.visibilitySamples.reduce((a, b) => a + b, 0) /
              Math.max(1, this.visibilitySamples.length);
            const avgAlignment =
              this.alignmentSamples.reduce((a, b) => a + b, 0) /
              Math.max(1, this.alignmentSamples.length);

            completedRep = {
              repNumber: this.repCount,
              timestampMs: nowMs,
              durationMs,
              minElbowAngle: Math.round(this.minElbowAngleInRep),
              maxElbowAngle: Math.round(this.maxElbowAngleInRep),
              avgVisibility: Number(avgVisibility.toFixed(2)),
              alignmentScore: Number(avgAlignment.toFixed(2)),
              stateSequence: [...this.stateSequence],
            };
          } else {
            this.state = "UP_POSITION";
            this.stateSequence = ["UP_POSITION"];
          }
        }
        break;
      }
    }

    return {
      state: this.state,
      elbowAngle: Math.round(angle),
      alignmentScore: Number(alignmentScore.toFixed(2)),
      confidence: Number(confidence.toFixed(2)),
      framingValid: true,
      framingIssue: null,
      repCount: this.repCount,
      pushupType: this.pushupType,
      completedRep,
    };
  }
}
