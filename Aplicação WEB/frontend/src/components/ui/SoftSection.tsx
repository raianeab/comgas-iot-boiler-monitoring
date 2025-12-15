import { useEffect, useRef, useState } from "react";

type SoftSectionProps = {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
  as?: keyof JSX.IntrinsicElements;
};

export default function SoftSection({ children, delayMs = 0, className, as = "div" }: SoftSectionProps) {
  const [ready, setReady] = useState(false);
  const timerRef = useRef<number | null>(null);
  useEffect(() => {
    timerRef.current = window.setTimeout(() => setReady(true), delayMs);
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [delayMs]);

  const Comp = as as any;
  return (
    <Comp
      className={
        `${className ?? ""} transition-all duration-200 ease-out ${ready ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"}`
      }
    >
      {children}
    </Comp>
  );
}