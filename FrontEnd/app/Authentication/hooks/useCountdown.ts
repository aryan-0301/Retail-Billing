import { useState, useEffect, useRef } from "react";
import { AppState, AppStateStatus } from "react-native";

interface UseCountdownResult {
  seconds: number;
  isActive: boolean;
  start: (seconds: number) => void;
  reset: () => void;
  stop: () => void;
  formatted: string;
}

export const useCountdown = (initialSeconds: number = 0, onEnd?: () => void): UseCountdownResult => {
  const [seconds, setSeconds] = useState(initialSeconds);
  const [isActive, setIsActive] = useState(false);

  // Ref to track end time for background handling
  const endTime = useRef<number | null>(null);
  // Keep onEnd in a ref to avoid stale closures in setInterval/effects if it changes
  const onEndRef = useRef(onEnd);

  useEffect(() => {
    onEndRef.current = onEnd;
  }, [onEnd]);

  const start = (newSeconds: number) => {
    setSeconds(newSeconds);
    setIsActive(true);
    endTime.current = Date.now() + newSeconds * 1000;
  };

  const stop = () => {
    setIsActive(false);
    endTime.current = null;
  };

  const reset = () => {
    setSeconds(0);
    setIsActive(false);
    endTime.current = null;
  };

  // Interval management
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isActive && endTime.current) {
      interval = setInterval(() => {
        if (!endTime.current) return;

        const remaining = Math.ceil((endTime.current - Date.now()) / 1000);

        if (remaining <= 0) {
          setSeconds(0);
          setIsActive(false);
          if (onEndRef.current) onEndRef.current();
        } else {
          setSeconds(remaining);
        }
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isActive]);

  // Handle app background/foreground state
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState: AppStateStatus) => {
      if (nextAppState === "active" && isActive && endTime.current) {
        const remaining = Math.ceil((endTime.current - Date.now()) / 1000);
        if (remaining <= 0) {
          setSeconds(0);
          setIsActive(false);
          if (onEndRef.current) onEndRef.current();
        } else {
          setSeconds(remaining);
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [isActive]);

  const formatTime = (time: number): string => {
    const minutes = Math.floor(time / 60);
    const secs = time % 60;
    return `${minutes}:${secs < 10 ? `0${secs}` : secs}`;
  };

  return {
    seconds,
    isActive,
    start,
    reset,
    stop,
    formatted: formatTime(seconds),
  };
};
