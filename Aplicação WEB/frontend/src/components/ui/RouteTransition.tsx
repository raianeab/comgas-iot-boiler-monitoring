import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

type RouteTransitionProps = {
  children: React.ReactNode;
  durationMs?: number;
};

export default function RouteTransition({ children, durationMs = 200 }: RouteTransitionProps) {
  const location = useLocation();
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<number | null>(null);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
  }, []);

  useEffect(() => {
    if (reduce) return; 
    setVisible(false);
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    timerRef.current = window.setTimeout(() => setVisible(true), durationMs);
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [location.pathname, reduce, durationMs]);

  return (
    <div
      style={{
        opacity: visible || reduce ? 1 : 0,
        transition: reduce ? undefined : `opacity ${durationMs}ms ease-in-out`,
      }}
    >
      {children}
    </div>
  );
}