import React, { useEffect, useRef, useState } from "react";

export function ManimAnimation({ frames, fps = 24 }: { frames: string[]; fps?: number }) {
  const [current, setCurrent] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!frames || frames.length === 0) return;
    setCurrent(0);
    clearInterval(intervalRef.current as any);
    intervalRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % frames.length);
    }, 1000 / fps);
    return () => clearInterval(intervalRef.current as any);
  }, [frames, fps]);

  if (!frames || frames.length === 0) return null;

  return (
    <img
      src={frames[current]}
      alt={`Frame ${current + 1}`}
      style={{ width: "100%", maxWidth: 400 }}
    />
  );
}
