import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings, Upload, Save } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useDevices, useDeviceConfig, useUpdateDeviceConfig, useTriggerOTA } from "@/hooks/useDevices";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

export default function Configuracao() {
  const { user } = useAuth();
  const { data: devicesData, isLoading: devicesLoading } = useDevices();
  const devices = devicesData?.devices || [];
  const firstDevice = devices[0];
  
  const { data: configData, isLoading: configLoading } = useDeviceConfig(firstDevice?.id?.toString() || "");
  const updateConfig = useUpdateDeviceConfig();
  const triggerOTA = useTriggerOTA();

  // Buscar status do dispositivo em tempo real
  const { data: deviceStatus } = useQuery({
    queryKey: ['deviceStatus', firstDevice?.device_uuid],
    queryFn: async () => {
      if (!firstDevice?.device_uuid) return null;
      
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const token = localStorage.getItem('token');
      
      const response = await fetch(`${API_URL}/api/device-status/${firstDevice.device_uuid}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!firstDevice?.device_uuid,
    refetchInterval: 5000, // Atualizar a cada 5 segundos
  });

  const [parameters, setParameters] = useState({
    efficiency: 0.85,
    calorific_value: 10.0,
    reading_interval_sec: 60,
    sending_interval_sec: 300
  });

  useEffect(() => {
    if (configData?.config) {
      setParameters({
        efficiency: configData.config.efficiency,
        calorific_value: configData.config.calorific_value,
        reading_interval_sec: configData.config.reading_interval_sec,
        sending_interval_sec: configData.config.sending_interval_sec
      });
    }
  }, [configData]);

  const handleSaveParameters = async () => {
    if (!firstDevice) {
      toast.error("Nenhum dispositivo encontrado");
      return;
    }

    try {
      await updateConfig.mutateAsync({
        deviceId: firstDevice.id.toString(),
        config: parameters
      });
    } catch (error) {
      // Erro já tratado pelo hook
    }
  };

  const handleOtaUpdate = async () => {
    if (!firstDevice) {
      toast.error("Nenhum dispositivo encontrado");
      return;
    }

    try {
      await triggerOTA.mutateAsync(firstDevice.id.toString());
    } catch (error) {
      // Erro já tratado pelo hook
    }
  };

  const isEngenheiro = user?.role === "engenheiro";
  const isLoading = devicesLoading || configLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Configuração</h2>
          <p className="text-muted-foreground">
            Informações e configurações do dispositivo
          </p>
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!firstDevice) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Configuração</h2>
          <p className="text-muted-foreground">
            Informações e configurações do dispositivo
          </p>
        </div>
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Nenhum dispositivo cadastrado no sistema.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-foreground">Configuração</h2>
        <p className="text-muted-foreground">
          Informações e configurações do dispositivo
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Informações do Dispositivo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">ID do Dispositivo</p>
              <p className="font-mono">{firstDevice.device_uuid}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Nome</p>
              <p>{firstDevice.name || 'Sem nome'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Localização</p>
              <p>{firstDevice.location || 'Não definida'}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge 
                variant={
                  deviceStatus?.status === 'online' ? 'default' :
                  deviceStatus?.status === 'warning' ? 'secondary' :
                  deviceStatus?.status === 'offline' ? 'destructive' : 'secondary'
                }
                className={
                  deviceStatus?.status === 'online' ? 'bg-green-500 text-white' :
                  deviceStatus?.status === 'warning' ? 'bg-yellow-500 text-white' :
                  deviceStatus?.status === 'offline' ? 'bg-red-600 text-white' : 'bg-gray-500 text-white'
                }
              >
                {deviceStatus?.status === 'online' ? 'Online' :
                 deviceStatus?.status === 'warning' ? 'Atenção' :
                 deviceStatus?.status === 'offline' ? 'Offline' : 'Desconhecido'}
              </Badge>
              {deviceStatus?.message && (
                <p className="text-xs text-muted-foreground mt-1">
                  {deviceStatus.message}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {isEngenheiro && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Parâmetros Técnicos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="efficiency">Eficiência</Label>
                  <Input
                    id="efficiency"
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={parameters.efficiency}
                    onChange={(e) => setParameters({ ...parameters, efficiency: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="calorific">Valor Calorífico (kWh/m³)</Label>
                  <Input
                    id="calorific"
                    type="number"
                    step="0.1"
                    value={parameters.calorific_value}
                    onChange={(e) => setParameters({ ...parameters, calorific_value: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reading">Intervalo de Leitura (segundos)</Label>
                  <Input
                    id="reading"
                    type="number"
                    value={parameters.reading_interval_sec}
                    onChange={(e) => setParameters({ ...parameters, reading_interval_sec: parseInt(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sending">Intervalo de Envio (segundos)</Label>
                  <Input
                    id="sending"
                    type="number"
                    value={parameters.sending_interval_sec}
                    onChange={(e) => setParameters({ ...parameters, sending_interval_sec: parseInt(e.target.value) })}
                  />
                </div>
              </div>
              <Button 
                onClick={handleSaveParameters} 
                disabled={updateConfig.isPending}
                className="w-full md:w-auto"
              >
                <Save className="h-4 w-4 mr-2" />
                {updateConfig.isPending ? 'Salvando...' : 'Salvar Configurações'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Atualização OTA</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Envie uma atualização de firmware para o dispositivo remotamente.
              </p>
              <Button 
                onClick={handleOtaUpdate}
                disabled={triggerOTA.isPending}
                variant="secondary"
              >
                <Upload className="h-4 w-4 mr-2" />
                {triggerOTA.isPending ? 'Iniciando...' : 'Iniciar Atualização OTA'}
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
