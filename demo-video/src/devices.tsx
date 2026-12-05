import { Video } from "@remotion/media";
import type React from "react";
import { staticFile } from "remotion";

// Real screen recordings of the app (public/clips), played inside CSS device frames.
// Phone clips are 390x844 CSS px at 3x; the desktop clip is 1440x900 at 1.5x.

export const PHONE_SCREEN_W = 400;
const PHONE_SCREEN_H = Math.round((PHONE_SCREEN_W * 844) / 390);

export const Phone: React.FC<{
  readonly clip: string;
  readonly playbackRate?: number;
  readonly style?: React.CSSProperties;
}> = ({ clip, playbackRate = 1, style }) => (
  <div
    style={{
      position: "relative",
      padding: 6,
      borderRadius: 74,
      background: "linear-gradient(145deg, #a9b8e8 0%, #6f81c4 40%, #4b5a96 70%, #8c9cd6 100%)",
      boxShadow: "0 50px 90px rgba(20, 10, 60, 0.45), 0 10px 24px rgba(0, 0, 0, 0.35)",
      ...style,
    }}
  >
    {/* Side buttons */}
    <div style={{ position: "absolute", left: -4, top: 170, width: 5, height: 64, borderRadius: 3, background: "#5b6aa6" }} />
    <div style={{ position: "absolute", left: -4, top: 250, width: 5, height: 64, borderRadius: 3, background: "#5b6aa6" }} />
    <div style={{ position: "absolute", right: -4, top: 210, width: 5, height: 96, borderRadius: 3, background: "#5b6aa6" }} />
    <div style={{ padding: 14, borderRadius: 68, background: "#050505" }}>
      <div
        style={{
          position: "relative",
          width: PHONE_SCREEN_W,
          height: PHONE_SCREEN_H,
          borderRadius: 54,
          overflow: "hidden",
          background: "#000",
        }}
      >
        <Video
          src={staticFile(`clips/${clip}.mp4`)}
          playbackRate={playbackRate}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        {/* Dynamic Island */}
        <div
          style={{
            position: "absolute",
            top: 10,
            left: "50%",
            translate: "-50% 0px",
            width: 112,
            height: 32,
            borderRadius: 20,
            background: "#000",
          }}
        />
      </div>
    </div>
  </div>
);

export const LAPTOP_SCREEN_W = 1000;
const LAPTOP_SCREEN_H = Math.round((LAPTOP_SCREEN_W * 900) / 1440);

export const Laptop: React.FC<{
  readonly clip: string;
  readonly playbackRate?: number;
  readonly style?: React.CSSProperties;
}> = ({ clip, playbackRate = 1, style }) => (
  <div style={{ position: "relative", width: LAPTOP_SCREEN_W + 220, ...style }}>
    {/* Lid */}
    <div
      style={{
        margin: "0 auto",
        width: LAPTOP_SCREEN_W + 36,
        padding: "22px 18px 30px",
        borderRadius: "28px 28px 6px 6px",
        background: "#0b0b0d",
        border: "3px solid #3a3d47",
        boxShadow: "0 40px 80px rgba(20, 10, 60, 0.35)",
      }}
    >
      <div style={{ width: LAPTOP_SCREEN_W, height: LAPTOP_SCREEN_H, overflow: "hidden", borderRadius: 4, background: "#000" }}>
        <Video
          src={staticFile(`clips/${clip}.mp4`)}
          playbackRate={playbackRate}
          muted
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </div>
    </div>
    {/* Base */}
    <div
      style={{
        position: "relative",
        height: 28,
        borderRadius: "4px 4px 26px 26px",
        background: "linear-gradient(180deg, #d9dbe2 0%, #a7aab4 55%, #6d707a 100%)",
        boxShadow: "0 24px 40px rgba(20, 10, 60, 0.25)",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 0,
          translate: "-50% 0px",
          width: 180,
          height: 12,
          borderRadius: "0 0 12px 12px",
          background: "#8d909a",
        }}
      />
    </div>
  </div>
);
