import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CalendarIcon, Download, Loader2 } from "lucide-react";
import { format as formatDate } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import api from "@/services/api";

export default function Exportar() {
  const { toast } = useToast();
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();
  const [granularity, setGranularity] = useState<string>("daily");
  const [exportFormat, setExportFormat] = useState<string>("csv");
  const [isLoading, setIsLoading] = useState(false);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [allData, setAllData] = useState<any[]>([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 50;

  const [metrics, setMetrics] = useState({
    energy: true,
    gas: true,
    temp_in: true,
    temp_out: true,
    flow: true,
  });

  const handleMetricChange = (metric: string, checked: boolean) => {
    setMetrics((prev) => ({ ...prev, [metric]: checked }));
  };

  const handleQuickPeriod = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    setStartDate(start);
    setEndDate(end);
  };

  // Função para agregar dados baseado na granularidade
  const aggregateData = (readings: any[], granularityType: string) => {
    if (granularityType === 'raw') {
      return readings; // Retorna dados brutos
    }

    const grouped: { [key: string]: any[] } = {};

    readings.forEach((reading) => {
      const date = new Date(reading.time);
      let key: string;

      if (granularityType === 'hourly') {
        // Agrupar por hora: YYYY-MM-DD HH:00
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:00`;
      } else { // daily
        // Agrupar por dia: YYYY-MM-DD
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      }

      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(reading);
    });

    // Calcular agregações
    const aggregated = Object.keys(grouped).sort().map((key) => {
      const group = grouped[key];
      const count = group.length;

      return {
        time: key,
        count: count,
        calculated_kwh: group.reduce((sum, r) => sum + (r.calculated_kwh || 0), 0),
        gas_m3: group.reduce((sum, r) => sum + (r.gas_m3 || 0), 0),
        temperature_ida: group.reduce((sum, r) => sum + (r.temperature_ida || 0), 0) / count,
        temperature_retorno: group.reduce((sum, r) => sum + (r.temperature_retorno || 0), 0) / count,
        flow_rate_lpm: group.reduce((sum, r) => sum + (r.flow_rate_lpm || 0), 0) / count,
      };
    });

    return aggregated;
  };

  // Carregar pré-visualização automaticamente quando datas, métricas ou granularidade mudarem
  useEffect(() => {
    if (startDate && endDate) {
      const loadPreview = async () => {
        setIsLoadingPreview(true);
        setPreviewData([]);

        try {
          const token = localStorage.getItem('token');
          const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

          // Construir URL com parâmetros de data
          const params = new URLSearchParams({
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
            limit: '10000' // Aumentar limite para permitir agregação
          });

          const response = await fetch(`${API_URL}/api/devices/data?${params}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Erro ao buscar dados' }));
            const errorMessage = errorData.error || `Erro HTTP: ${response.status}`;
            throw new Error(errorMessage);
          }
          
          const data = await response.json();
          const readings = data.data || [];

          // Agregar dados baseado na granularidade
          const aggregated = aggregateData(readings, granularity);

          // Armazenar todos os dados agregados
          setAllData(aggregated);
          setCurrentPage(1);
          
          // Mostrar primeira página
          const preview = aggregated.slice(0, rowsPerPage);
          setPreviewData(preview);
        } catch (error: any) {
          console.error("Erro ao carregar pré-visualização:", error);
          toast({
            title: "Erro ao carregar dados",
            description: error.message || "Erro ao buscar dados para pré-visualização. Verifique as datas selecionadas.",
            variant: "destructive",
          });
        } finally {
          setIsLoadingPreview(false);
        }
      };

      loadPreview();
    } else {
      setPreviewData([]);
      setAllData([]);
      setCurrentPage(1);
    }
  }, [startDate, endDate, metrics, granularity]); // Adicionado granularity

  // Atualizar dados exibidos quando a página mudar
  useEffect(() => {
    if (allData.length > 0) {
      const startIndex = (currentPage - 1) * rowsPerPage;
      const endIndex = startIndex + rowsPerPage;
      setPreviewData(allData.slice(startIndex, endIndex));
    }
  }, [currentPage, allData]);

  const totalPages = Math.ceil(allData.length / rowsPerPage);
  const startRow = allData.length > 0 ? (currentPage - 1) * rowsPerPage + 1 : 0;
  const endRow = Math.min(currentPage * rowsPerPage, allData.length);

  const validateDates = (): boolean => {
    if (!startDate || !endDate) {
      toast({
        title: "Erro de validação",
        description: "Por favor, selecione as datas de início e fim.",
        variant: "destructive",
      });
      return false;
    }

    const today = new Date();
    today.setHours(23, 59, 59, 999); // Fim do dia de hoje

    if (startDate > today) {
      toast({
        title: "Erro de validação",
        description: "A data de início não pode ser no futuro.",
        variant: "destructive",
      });
      return false;
    }

    if (endDate > today) {
      toast({
        title: "Erro de validação",
        description: "A data de fim não pode ser no futuro.",
        variant: "destructive",
      });
      return false;
    }

    if (endDate < startDate) {
      toast({
        title: "Erro de validação",
        description: "A data de fim não pode ser anterior à data de início.",
        variant: "destructive",
      });
      return false;
    }

    const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 180) {
      toast({
        title: "Erro de validação",
        description: "O intervalo máximo permitido é de 180 dias.",
        variant: "destructive",
      });
      return false;
    }

    const selectedMetrics = Object.values(metrics).filter(Boolean);
    if (selectedMetrics.length === 0) {
      toast({
        title: "Erro de validação",
        description: "Selecione pelo menos uma métrica para exportar.",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleExport = async () => {
    if (!validateDates()) return;

    setIsLoading(true);

    try {
      const selectedMetrics = Object.keys(metrics).filter((key) => metrics[key as keyof typeof metrics]);
      
      const token = localStorage.getItem('token');
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

      const response = await fetch(`${API_URL}/export/data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          startDate: startDate!.toISOString(),
          endDate: endDate!.toISOString(),
          granularity,
          metrics: selectedMetrics,
          format: exportFormat,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Erro ao gerar relatório' }));
        throw new Error(errorData.error || `Erro HTTP: ${response.status}`);
      }

      // Obter o blob do CSV
      const blob = await response.blob();
      
      // Criar download do arquivo
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      
      const filename = `relatorio_thermoflow_${formatDate(startDate!, "yyyy-MM-dd")}_a_${formatDate(endDate!, "yyyy-MM-dd")}.${exportFormat}`;
      link.setAttribute("download", filename);
      
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Exportação concluída",
        description: "O arquivo foi baixado com sucesso.",
      });
    } catch (error: any) {
      console.error("Erro ao exportar:", error);
      
      toast({
        title: "Erro ao exportar",
        description: error.message || "Erro ao gerar relatório. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Exportar Dados</h1>
        <p className="text-muted-foreground">
          Gere relatórios personalizados com os dados do sistema
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Configuração do Relatório</CardTitle>
          <CardDescription>
            Selecione o período, granularidade e métricas para exportação
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Seleção de Período */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-semibold">Período</Label>
              <p className="text-sm text-muted-foreground mb-3">
                Selecione o intervalo de datas (máximo 180 dias)
              </p>
            </div>

            {/* Botões de atalho */}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => handleQuickPeriod(7)}>
                Últimos 7 dias
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleQuickPeriod(30)}>
                Últimos 30 dias
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleQuickPeriod(90)}>
                Últimos 90 dias
              </Button>
            </div>

            {/* Date Pickers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Data de Início</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !startDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? formatDate(startDate, "PPP", { locale: ptBR }) : "Selecione a data"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={setStartDate}
                      initialFocus
                      locale={ptBR}
                      disabled={(date) => date > new Date()}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label>Data de Fim</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !endDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? formatDate(endDate, "PPP", { locale: ptBR }) : "Selecione a data"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={endDate}
                      onSelect={setEndDate}
                      initialFocus
                      locale={ptBR}
                      disabled={(date) => {
                        const today = new Date();
                        if (date > today) return true; // Desabilita datas futuras
                        if (startDate && date < startDate) return true; // Desabilita datas antes do início
                        return false;
                      }}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>

          {/* Granularidade */}
          <div className="space-y-3">
            <div>
              <Label className="text-base font-semibold">Granularidade</Label>
              <p className="text-sm text-muted-foreground">
                Nível de agregação dos dados
              </p>
            </div>
            <RadioGroup value={granularity} onValueChange={setGranularity}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="hourly" id="hourly" />
                <Label htmlFor="hourly" className="font-normal cursor-pointer">
                  Dados Horários - Média (temp) e Soma (kWh, m³) por hora
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="daily" id="daily" />
                <Label htmlFor="daily" className="font-normal cursor-pointer">
                  Dados Diários - Média (temp) e Soma (kWh, m³) por dia
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="raw" id="raw" />
                <Label htmlFor="raw" className="font-normal cursor-pointer">
                  Dados Brutos - Leituras individuais (limitado a 10.000 registros)
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Métricas */}
          <div className="space-y-3">
            <div>
              <Label className="text-base font-semibold">Métricas</Label>
              <p className="text-sm text-muted-foreground">
                Selecione as colunas que deseja incluir no relatório
              </p>
            </div>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="energy"
                  checked={metrics.energy}
                  onCheckedChange={(checked) => handleMetricChange("energy", checked as boolean)}
                />
                <Label htmlFor="energy" className="font-normal cursor-pointer">
                  Energia Térmica (kWh)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="gas"
                  checked={metrics.gas}
                  onCheckedChange={(checked) => handleMetricChange("gas", checked as boolean)}
                />
                <Label htmlFor="gas" className="font-normal cursor-pointer">
                  Consumo Estimado de Gás (m³)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="temp_in"
                  checked={metrics.temp_in}
                  onCheckedChange={(checked) => handleMetricChange("temp_in", checked as boolean)}
                />
                <Label htmlFor="temp_in" className="font-normal cursor-pointer">
                  Temperatura de Ida (°C)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="temp_out"
                  checked={metrics.temp_out}
                  onCheckedChange={(checked) => handleMetricChange("temp_out", checked as boolean)}
                />
                <Label htmlFor="temp_out" className="font-normal cursor-pointer">
                  Temperatura de Retorno (°C)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="flow"
                  checked={metrics.flow}
                  onCheckedChange={(checked) => handleMetricChange("flow", checked as boolean)}
                />
                <Label htmlFor="flow" className="font-normal cursor-pointer">
                  Vazão (L/min)
                </Label>
              </div>
            </div>
          </div>

          {/* Formato */}
          <div className="space-y-3">
            <div>
              <Label className="text-base font-semibold">Formato</Label>
              <p className="text-sm text-muted-foreground">
                Tipo de arquivo para exportação
              </p>
            </div>
            <Select value={exportFormat} onValueChange={setExportFormat}>
              <SelectTrigger className="w-full md:w-[300px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV (Valores Separados por Vírgula)</SelectItem>
                <SelectItem value="xlsx">
                  Excel (.xlsx)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Botão de Exportação */}
      <Card>
        <CardContent className="pt-6">
          <Button
            onClick={handleExport}
            disabled={isLoading || !startDate || !endDate}
            size="lg"
            className="w-full"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Exportando...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Gerar e Baixar Relatório
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Pré-visualização dos Dados */}
      {(startDate && endDate) && (
        <Card>
          <CardHeader>
            <CardTitle>Pré-visualização dos Dados</CardTitle>
            <CardDescription>
              {isLoadingPreview 
                ? "Carregando dados..." 
                : allData.length > 0 
                  ? `Mostrando ${startRow} a ${endRow} de ${allData.length} registros`
                  : "Nenhum dado encontrado para o período selecionado"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingPreview ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : previewData.length > 0 ? (
              <>
                <div className="mb-3 text-sm text-muted-foreground">
                  {granularity === 'raw' && '📊 Dados Brutos - Leituras individuais'}
                  {granularity === 'hourly' && '📊 Dados Horários - Soma (energia/gás) e Média (temp/vazão) por hora'}
                  {granularity === 'daily' && '📊 Dados Diários - Soma (energia/gás) e Média (temp/vazão) por dia'}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border border-border">
                <thead>
                  <tr className="bg-muted">
                    <th className="border border-border px-3 py-2 text-left text-sm font-medium">
                      {granularity === 'raw' ? 'Data/Hora' : granularity === 'hourly' ? 'Hora' : 'Data'}
                    </th>
                    {granularity !== 'raw' && (
                      <th className="border border-border px-3 py-2 text-left text-sm font-medium">
                        Leituras
                      </th>
                    )}
                    {metrics.energy && (
                      <th className="border border-border px-3 py-2 text-left text-sm font-medium">
                        {granularity === 'raw' ? 'Energia (kWh)' : 'Energia Total (kWh)'}
                      </th>
                    )}
                    {metrics.gas && (
                      <th className="border border-border px-3 py-2 text-left text-sm font-medium">
                        {granularity === 'raw' ? 'Gás (m³)' : 'Gás Total (m³)'}
                      </th>
                    )}
                    {metrics.temp_in && (
                      <th className="border border-border px-3 py-2 text-left text-sm font-medium">
                        {granularity === 'raw' ? 'Temp. Ida (°C)' : 'Temp. Ida Média (°C)'}
                      </th>
                    )}
                    {metrics.temp_out && (
                      <th className="border border-border px-3 py-2 text-left text-sm font-medium">
                        {granularity === 'raw' ? 'Temp. Retorno (°C)' : 'Temp. Retorno Média (°C)'}
                      </th>
                    )}
                    {metrics.flow && (
                      <th className="border border-border px-3 py-2 text-left text-sm font-medium">
                        {granularity === 'raw' ? 'Vazão (L/min)' : 'Vazão Média (L/min)'}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {previewData.map((row, index) => (
                    <tr key={index} className={index % 2 === 0 ? "bg-background" : "bg-muted/50"}>
                      <td className="border border-border px-3 py-2 text-sm">
                        {granularity === 'raw' 
                          ? new Date(row.time).toLocaleString('pt-BR')
                          : row.time
                        }
                      </td>
                      {granularity !== 'raw' && (
                        <td className="border border-border px-3 py-2 text-sm">
                          {row.count || 0}
                        </td>
                      )}
                      {metrics.energy && (
                        <td className="border border-border px-3 py-2 text-sm">
                          {(row.calculated_kwh || 0).toFixed(4)}
                        </td>
                      )}
                      {metrics.gas && (
                        <td className="border border-border px-3 py-2 text-sm">
                          {(row.gas_m3 || 0).toFixed(6)}
                        </td>
                      )}
                      {metrics.temp_in && (
                        <td className="border border-border px-3 py-2 text-sm">
                          {(row.temperature_ida || 0).toFixed(1)}
                        </td>
                      )}
                      {metrics.temp_out && (
                        <td className="border border-border px-3 py-2 text-sm">
                          {(row.temperature_retorno || 0).toFixed(1)}
                        </td>
                      )}
                      {metrics.flow && (
                        <td className="border border-border px-3 py-2 text-sm">
                          {(row.flow_rate_lpm || 0).toFixed(2)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
                </div>
                
                {/* Paginação */}
                {totalPages > 1 && (
                  <div className="mt-4 flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Página {currentPage} de {totalPages}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                      >
                        Primeira
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                      >
                        Anterior
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Próxima
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(totalPages)}
                        disabled={currentPage === totalPages}
                      >
                        Última
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Nenhum dado disponível para o período selecionado
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
