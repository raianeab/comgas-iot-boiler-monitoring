import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { MonthlyCostBreakdownPanel } from "@/components/dashboard/MonthlyCostBreakdownPanel";
import { useNavigate } from "react-router-dom";

export default function DetailedFinancialDashboard() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | null>(null);
  const [reduce, setReduce] = useState(false);
  const FADE_MS = 200;
  useEffect(() => {
    setVisible(true);
    if (typeof window !== "undefined" && window.matchMedia) {
      setReduce(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  return (
    <div
      className="space-y-6"
      style={{
        opacity: visible ? 1 : 0,
        transition: reduce ? undefined : `opacity ${FADE_MS}ms ease-in-out`,
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-foreground">Análise detalhada</h2>
        <Button
          variant="outline"
          size="lg"
          className="gap-2"
          onClick={() => {
            setVisible(false);
            if (reduce) {
              navigate("/");
              return;
            }
            timerRef.current = window.setTimeout(() => navigate("/"), FADE_MS);
          }}
        > 
          <ChevronLeft className="h-5 w-5" />
          Voltar
        </Button>
      </div>
      <MonthlyCostBreakdownPanel />
    </div>
  );
}