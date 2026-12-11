"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Pause, Play } from "lucide-react";

interface AudioPlayerProps {
  src: string;
  onError: () => void;
}

const SPEEDS = [1, 1.5, 2] as const;

function clock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Nota de voz estilo WhatsApp: play, barra para adelantar y velocidad.
// El <audio> nativo se veia gris y distinto en cada navegador.
export default function AudioPlayer({ src, onError }: AudioPlayerProps) {
  const t = useTranslations("dashboard.chat");
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = speed;
  }, [speed]);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  };

  const known = Number.isFinite(duration) && duration > 0;
  const progress = known ? Math.min(1, current / duration) : 0;

  return (
    <div className="tf-audio">
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onError={onError}
      />
      <button type="button" className="tf-audio-play" onClick={toggle} aria-label={t(playing ? "audioPause" : "audioPlay")}>
        {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" style={{ marginLeft: 2 }} />}
      </button>
      <input
        type="range"
        className="tf-audio-bar"
        min={0}
        max={known ? duration : 1}
        step={0.01}
        value={known ? current : 0}
        disabled={!known}
        onChange={(e) => {
          if (ref.current) ref.current.currentTime = Number(e.target.value);
        }}
        aria-label={t("audioSeek")}
        style={{ ["--p" as string]: `${progress * 100}%` }}
      />
      <span className="tf-audio-time tf-num">{clock(playing || current > 0 ? current : duration)}</span>
      <button
        type="button"
        className="tf-audio-speed tf-num"
        onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
        aria-label={t("audioSpeed")}
      >
        {speed}×
      </button>
    </div>
  );
}
