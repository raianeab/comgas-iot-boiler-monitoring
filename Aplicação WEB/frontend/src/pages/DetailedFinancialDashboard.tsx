import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { MonthlyCostBreakdownPanel } from "@/components/dashboard/MonthlyCostBreakdownPanel";
import { useNavigate } from "react-router-dom";

export default function DetailedFinancialDashboard() {
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  useEffect(() => { setVisible(true); }, []);

  return (
    <div className={`space-y-6 transition-opacity duration-150 ease-out ${visible ? 'opacity-100' : 'opacity-0'}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-foreground">Análise detalhada</h2>
        <Button
          variant="outline"
          size="lg"
          className="gap-2"
          onClick={() => {
            setVisible(false);
            setTimeout(() => navigate("/"), 150);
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