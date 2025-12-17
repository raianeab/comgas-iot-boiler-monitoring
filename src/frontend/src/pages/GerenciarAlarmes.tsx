import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Plus, Pencil, Trash2, AlertCircle, ChevronDown } from "lucide-react";
import Skeleton from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface AlertRule {
  id: number;
  name: string;
  metric: string;
  condition: string;
  threshold_value?: number;
  threshold_min?: number;
  threshold_max?: number;
  severity: string;
  is_active: boolean;
  created_by_name?: string;
  created_at: string;
}

const metricOptions = [
  { value: "energy_daily", label: "Energia Térmica Diária", unit: "kWh" },
  { value: "gas_daily", label: "Consumo Gás Diário", unit: "m³" },
  { value: "cost_daily", label: "Custo Estimado Diário", unit: "R$" },
  { value: "temp_ida", label: "Temperatura de Ida", unit: "°C" },
  { value: "temp_retorno", label: "Temperatura de Retorno", unit: "°C" },
  { value: "delta_t", label: "Delta T", unit: "°C" },
  { value: "flow_rate", label: "Vazão", unit: "L/min" },
];

const conditionOptions = [
  { value: "greater_than", label: "É maior que (>)" },
  { value: "less_than", label: "É menor que (<)" },
  { value: "outside_range", label: "Está fora do intervalo" },
  { value: "inside_range", label: "Está dentro do intervalo" },
];

const severityOptions = [
  { value: "low", label: "Baixa", color: "bg-blue-500" },
  { value: "medium", label: "Média", color: "bg-yellow-500" },
  { value: "high", label: "Alta", color: "bg-orange-500" },
  { value: "critical", label: "Crítica", color: "bg-red-500" },
];

export default function GerenciarAlarmes() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    metric: "energy_daily",
    condition: "greater_than",
    threshold_value: "",
    threshold_min: "",
    threshold_max: "",
    severity: "medium",
    notification_email: "",
  });

  // Buscar regras
  const { data: rulesData, isLoading } = useQuery({
    queryKey: ["alertRules"],
    queryFn: async () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/api/alert-rules`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error("Erro ao buscar regras");
      return response.json();
    },
  });

  const rules: AlertRule[] = rulesData?.rules || [];
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const toggleExpanded = (id: number) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  // Criar regra
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const csrfToken = localStorage.getItem('csrfToken');

      const response = await fetch(`${API_URL}/api/alert-rules`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error("Erro ao criar regra");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alertRules"] });
      toast.success("Regra criada com sucesso!");
      setIsDialogOpen(false);
      resetForm();
    },
    onError: () => {
      toast.error("Erro ao criar regra");
    },
  });

  // Atualizar regra
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const csrfToken = localStorage.getItem('csrfToken');

      const response = await fetch(`${API_URL}/api/alert-rules/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        credentials: 'include',
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error("Erro ao atualizar regra");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alertRules"] });
      toast.success("Regra atualizada com sucesso!");
      setIsDialogOpen(false);
      setEditingRule(null);
      resetForm();
    },
    onError: () => {
      toast.error("Erro ao atualizar regra");
    },
  });

  // Deletar regra
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const csrfToken = localStorage.getItem('csrfToken');

      const response = await fetch(`${API_URL}/api/alert-rules/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        credentials: 'include',
      });

      if (!response.ok) throw new Error("Erro ao deletar regra");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alertRules"] });
      toast.success("Regra deletada com sucesso!");
    },
    onError: () => {
      toast.error("Erro ao deletar regra");
    },
  });

  // Toggle ativo/inativo
  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: number; is_active: boolean }) => {
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";
      const token = localStorage.getItem("token");
      const csrfToken = localStorage.getItem('csrfToken');

      const response = await fetch(`${API_URL}/api/alert-rules/${id}/toggle`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
        },
        credentials: 'include',
        body: JSON.stringify({ is_active }),
      });

      if (!response.ok) throw new Error("Erro ao alternar regra");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["alertRules"] });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      metric: "energy_daily",
      condition: "greater_than",
      threshold_value: "",
      threshold_min: "",
      threshold_max: "",
      severity: "medium",
      notification_email: "",
    });
  };

  const handleEdit = (rule: AlertRule) => {
    setEditingRule(rule);
    setFormData({
      name: rule.name,
      metric: rule.metric,
      condition: rule.condition,
      threshold_value: rule.threshold_value?.toString() || "",
      threshold_min: rule.threshold_min?.toString() || "",
      threshold_max: rule.threshold_max?.toString() || "",
      severity: rule.severity,
      notification_email: (rule as any).notification_email || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const data = {
      name: formData.name,
      metric: formData.metric,
      condition: formData.condition,
      threshold_value: formData.threshold_value ? parseFloat(formData.threshold_value) : null,
      threshold_min: formData.threshold_min ? parseFloat(formData.threshold_min) : null,
      threshold_max: formData.threshold_max ? parseFloat(formData.threshold_max) : null,
      severity: formData.severity,
      notification_email: formData.notification_email || null,
      is_active: true,
    };

    if (editingRule) {
      updateMutation.mutate({ id: editingRule.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const getMetricLabel = (metric: string) => {
    return metricOptions.find((m) => m.value === metric)?.label || metric;
  };

  const getMetricUnit = (metric: string) => {
    return metricOptions.find((m) => m.value === metric)?.unit || "";
  };

  const getConditionLabel = (condition: string) => {
    return conditionOptions.find((c) => c.value === condition)?.label || condition;
  };

  const getSeverityColor = (severity: string) => {
    return severityOptions.find((s) => s.value === severity)?.color || "bg-muted";
  };

  const getSeverityLabel = (severity: string) => {
    return severityOptions.find((s) => s.value === severity)?.label || severity;
  };

  const formatCondition = (rule: AlertRule) => {
    const unit = getMetricUnit(rule.metric);
    const condition = getConditionLabel(rule.condition);

    if (rule.condition === "greater_than" || rule.condition === "less_than") {
      return `${condition} ${rule.threshold_value} ${unit}`;
    } else {
      return `${condition} [${rule.threshold_min}, ${rule.threshold_max}] ${unit}`;
    }
  };

  const canManage = user?.role === "admin" || user?.role === "engenheiro" || user?.role === "zelador";

  const needsRange = formData.condition === "outside_range" || formData.condition === "inside_range";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Gerenciar Alarmes</h2>
          <p className="text-muted-foreground">
            Configure regras personalizadas de alerta para monitoramento
          </p>
        </div>

        {canManage && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => { setEditingRule(null); resetForm(); }}>
                <Plus className="h-4 w-4 mr-2" />
                Criar Novo Alarme
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingRule ? "Editar Alarme" : "Criar Novo Alarme"}
                </DialogTitle>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome do Alarme</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ex: Alerta Consumo Elevado"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="metric">Métrica Monitorada</Label>
                    <Select
                      value={formData.metric}
                      onValueChange={(value) => setFormData({ ...formData, metric: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {metricOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label} ({option.unit})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="condition">Condição</Label>
                    <Select
                      value={formData.condition}
                      onValueChange={(value) => setFormData({ ...formData, condition: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {conditionOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {needsRange ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="threshold_min">Valor Mínimo</Label>
                      <Input
                        id="threshold_min"
                        type="number"
                        step="0.01"
                        value={formData.threshold_min}
                        onChange={(e) => setFormData({ ...formData, threshold_min: e.target.value })}
                        placeholder="0"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="threshold_max">Valor Máximo</Label>
                      <Input
                        id="threshold_max"
                        type="number"
                        step="0.01"
                        value={formData.threshold_max}
                        onChange={(e) => setFormData({ ...formData, threshold_max: e.target.value })}
                        placeholder="100"
                        required
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="threshold_value">
                      Valor Limite ({getMetricUnit(formData.metric)})
                    </Label>
                    <Input
                      id="threshold_value"
                      type="number"
                      step="0.01"
                      value={formData.threshold_value}
                      onChange={(e) => setFormData({ ...formData, threshold_value: e.target.value })}
                      placeholder="0"
                      required
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="severity">Severidade</Label>
                  <Select
                    value={formData.severity}
                    onValueChange={(value) => setFormData({ ...formData, severity: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {severityOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${option.color}`} />
                            {option.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notification_email">Email para Notificações (Opcional)</Label>
                  <Input
                    id="notification_email"
                    type="email"
                    value={formData.notification_email}
                    onChange={(e) => setFormData({ ...formData, notification_email: e.target.value })}
                    placeholder="exemplo@email.com"
                  />
                  <p className="text-xs text-muted-foreground">
                    Se não preenchido, será usado o email padrão do sistema (TEST_EMAIL)
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsDialogOpen(false);
                      setEditingRule(null);
                      resetForm();
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit">
                    {editingRule ? "Atualizar" : "Criar"} Alarme
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Regras de Alerta Configuradas</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="p-4 space-y-3">
              <Skeleton className="h-6" />
              <Skeleton className="h-6" />
              <Skeleton className="h-6" />
            </div>
          ) : rules.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                Nenhuma regra de alarme configurada ainda.
              </p>
              {canManage && (
                <p className="text-sm text-muted-foreground mt-2">
                  Clique em "Criar Novo Alarme" para começar.
                </p>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Métrica</TableHead>
                  <TableHead>Condição</TableHead>
                  <TableHead>Severidade</TableHead>
                  <TableHead>Status</TableHead>
                  {canManage && <TableHead className="text-right">Ações</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rules.map((rule) => (
                  <>
                    <TableRow key={rule.id} className="align-top">
                      <TableCell className="font-medium">{rule.name}</TableCell>
                      <TableCell>{getMetricLabel(rule.metric)}</TableCell>
                      <TableCell className="text-sm">{formatCondition(rule)}</TableCell>
                      <TableCell>
                        <Badge className={getSeverityColor(rule.severity)}>
                          {getSeverityLabel(rule.severity)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {canManage ? (
                          <Switch
                            checked={rule.is_active}
                            onCheckedChange={(checked) =>
                              toggleMutation.mutate({ id: rule.id, is_active: checked })
                            }
                          />
                        ) : (
                          <Badge variant={rule.is_active ? "default" : "secondary"}>
                            {rule.is_active ? "Ativo" : "Inativo"}
                          </Badge>
                        )}
                      </TableCell>
                      {canManage && (
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(rule)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (confirm("Tem certeza que deseja deletar esta regra?")) {
                                  deleteMutation.mutate(rule.id);
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleExpanded(rule.id)}
                              aria-expanded={!!expanded[rule.id]}
                            >
                              <ChevronDown className={`h-4 w-4 transition-transform ${expanded[rule.id] ? 'rotate-180' : ''}`} />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                    {expanded[rule.id] && (
                      <TableRow key={`details-${rule.id}`}>
                        <TableCell colSpan={6}>
                          <div className="rounded-md border bg-muted/30 p-3 grid md:grid-cols-3 gap-3 text-sm">
                            <div>
                              <span className="text-muted-foreground">Criado por</span>
                              <div className="font-medium">{rule.created_by_name || '—'}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Criado em</span>
                              <div className="font-medium">{new Date(rule.created_at).toLocaleString('pt-BR')}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">UUID</span>
                              <div className="font-mono">{rule.id}</div>
                            </div>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
