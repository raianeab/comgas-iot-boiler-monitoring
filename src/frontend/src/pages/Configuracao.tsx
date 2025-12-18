import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Settings, Upload, Save, Rocket, Trash2, Download, CheckCircle, Loader2, AlertCircle as AlertCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useDevices, useDeviceConfig, useUpdateDeviceConfig, useTriggerOTA } from "@/hooks/useDevices";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface Firmware {
  filename: string;
  size: number;
  uploadDate: string;
  url: string;
}

// Componente OTA Section
function OTASection({ deviceUuid }: { deviceUuid: string }) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [firmwares, setFirmwares] = useState<Firmware[]>([]);
  const [version, setVersion] = useState('');
  const [uploadedFirmwareUrl, setUploadedFirmwareUrl] = useState('');

  // Carregar lista de firmwares
  const loadFirmwares = async () => {
    try {
      const response = await fetch(`${API_URL}/api/ota/list`);
      const data = await response.json();
      setFirmwares(data.firmwares || []);
    } catch (error) {
      console.error('Erro ao carregar firmwares:', error);
    }
  };

  useEffect(() => {
    loadFirmwares();
  }, []);

  // Selecionar arquivo
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.bin')) {
        toast.error('Apenas arquivos .bin são permitidos');
        return;
      }
      setSelectedFile(file);
    }
  };

  // Upload do firmware para servidor local
  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Selecione um arquivo .bin primeiro');
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('firmware', selectedFile);

      // Upload para servidor local
      const response = await fetch(`${API_URL}/api/ota/upload`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setUploadedFirmwareUrl(data.firmwareUrl);
        toast.success(`Firmware enviado com sucesso!`);
        console.log('Firmware URL:', data.firmwareUrl);
        loadFirmwares();
      } else {
        throw new Error(data.error || data.message || 'Erro no upload');
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  // Deploy OTA
  const handleDeploy = async (firmwareUrl?: string) => {
    const urlToUse = firmwareUrl || uploadedFirmwareUrl;

    if (!urlToUse) {
      toast.error('Faça upload de um firmware primeiro');
      return;
    }

    console.log('🚀 [OTA Deploy] Iniciando...');
    console.log('Device UUID:', deviceUuid);
    console.log('Firmware URL:', urlToUse);
    console.log('Version:', version);
    console.log('API URL:', `${API_URL}/api/ota/deploy`);

    setDeploying(true);

    try {
      const requestBody = {
        deviceUuid,
        firmwareUrl: urlToUse,
        version: version || 'unknown',
      };
      
      console.log('Request body:', requestBody);

      const response = await fetch(`${API_URL}/api/ota/deploy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);

      if (data.success) {
        toast.success(`Comando OTA enviado ao dispositivo!`);
        console.log('✅ Deploy bem-sucedido');
      } else {
        throw new Error(data.error || 'Erro no deploy');
      }
    } catch (error: any) {
      console.error('❌ Erro no deploy:', error);
      toast.error(error.message);
    } finally {
      setDeploying(false);
    }
  };

  // Remover firmware
  const handleDelete = async (filename: string) => {
    if (!confirm(`Deseja remover o firmware ${filename}?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/api/ota/firmware/${filename}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`${filename} foi removido`);
        loadFirmwares();
      }
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Rocket className="w-5 h-5" />
          Atualização OTA (Over-The-Air)
        </CardTitle>
        <CardDescription>
          Atualize o firmware do dispositivo remotamente
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Upload e Deploy em uma linha */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Upload */}
          <div className="space-y-3">
            <Label>1. Selecione o firmware (.bin)</Label>
            <div className="relative">
              <input
                id="firmware-file"
                type="file"
                accept=".bin"
                onChange={handleFileSelect}
                disabled={uploading}
                className="hidden"
              />
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => document.getElementById('firmware-file')?.click()}
                disabled={uploading}
              >
                <Upload className="w-4 h-4 mr-2" />
                {selectedFile ? selectedFile.name : 'Escolher arquivo .bin'}
              </Button>
            </div>
            {selectedFile && (
              <p className="text-xs text-muted-foreground">
                {(selectedFile.size / 1024).toFixed(2)} KB
              </p>
            )}
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
              className="w-full"
              size="sm"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Fazer Upload
                </>
              )}
            </Button>
          </div>

          {/* Deploy */}
          <div className="space-y-3">
            <Label>2. Enviar para o dispositivo</Label>
            {uploadedFirmwareUrl && (
              <div className="p-2 bg-muted rounded text-xs break-all">
                {uploadedFirmwareUrl}
              </div>
            )}
            <Button
              onClick={() => handleDeploy()}
              disabled={!uploadedFirmwareUrl || deploying}
              className="w-full"
              size="sm"
            >
              {deploying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  <Rocket className="w-4 h-4 mr-2" />
                  Iniciar OTA
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Status */}
        {uploadedFirmwareUrl && (
          <Alert>
            <CheckCircle className="w-4 h-4" />
            <AlertDescription className="text-xs">
              Firmware pronto para deploy
            </AlertDescription>
          </Alert>
        )}

        {/* Histórico compacto */}
        {firmwares.length > 0 && (
          <div className="pt-4 border-t">
            <Label className="text-sm mb-2 block">Firmwares anteriores</Label>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {firmwares.slice(0, 5).map((firmware) => (
                <div
                  key={firmware.filename}
                  className="flex items-center justify-between p-2 border rounded text-sm"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{firmware.filename}</p>
                    <p className="text-xs text-muted-foreground">
                      {(firmware.size / 1024).toFixed(0)} KB
                    </p>
                  </div>
                  <div className="flex gap-1 ml-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeploy(firmware.url)}
                      className="h-8 px-2"
                    >
                      <Rocket className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(firmware.filename)}
                      className="h-8 px-2"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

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

  const [priceConfig, setPriceConfig] = useState({
    gasPricePerM3: 5.0,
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

  // Buscar configuração de preços
  const { data: priceConfigData, refetch: refetchPriceConfig } = useQuery({
    queryKey: ['priceConfig'],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/price-config`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      if (!response.ok) throw new Error('Erro ao buscar configuração de preços');
      return response.json();
    },
  });

  useEffect(() => {
    if (priceConfigData) {
      setPriceConfig({
        gasPricePerM3: priceConfigData.gasPricePerM3 || 5.0,
      });
    }
  }, [priceConfigData]);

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
                  deviceStatus?.status === 'offline' || deviceStatus?.status === 'error' || deviceStatus?.status === 'unknown' ? 'destructive' : 'secondary'
                }
                className={
                  deviceStatus?.status === 'online' ? 'bg-success text-success-foreground' :
                  deviceStatus?.status === 'warning' ? 'bg-warning text-warning-foreground' :
                  deviceStatus?.status === 'offline' || deviceStatus?.status === 'error' || deviceStatus?.status === 'unknown' ? 'bg-destructive text-destructive-foreground' : 'bg-muted text-foreground'
                }
              >
                {deviceStatus?.status === 'online' ? 'Online' :
                 deviceStatus?.status === 'warning' ? 'Atenção' :
                 deviceStatus?.status === 'offline' ? 'Offline' :
                 deviceStatus?.status === 'error' ? 'Erro' : 'Erro'}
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
              <CardTitle>Configuração de Preço do Gás</CardTitle>
              <CardDescription>
                Configure o preço do gás (R$/m³) para cálculos de custo mensal.
                O custo é calculado como: consumo de gás × preço do gás.
                A energia (kWh) é apenas uma métrica derivada que mostra quanta energia térmica foi gerada.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 max-w-md">
                <Label htmlFor="gasPrice">Preço do Gás (R$/m³)</Label>
                <Input
                  id="gasPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  value={priceConfig.gasPricePerM3}
                  onChange={(e) => setPriceConfig({ gasPricePerM3: parseFloat(e.target.value) || 0 })}
                />
                <p className="text-xs text-muted-foreground">
                  Preço por metro cúbico de gás. Este valor será usado para calcular o custo mensal.
                </p>
              </div>
              <Button
                onClick={async () => {
                  try {
                    const token = localStorage.getItem('token');
                    const response = await fetch(`${API_URL}/api/price-config`, {
                      method: 'PUT',
                      headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                      },
                      body: JSON.stringify(priceConfig),
                    });
                    if (!response.ok) throw new Error('Erro ao salvar configuração');
                    await refetchPriceConfig();
                    toast.success('Preço do gás salvo com sucesso!');
                  } catch (error: any) {
                    toast.error(error.message || 'Erro ao salvar configuração de preço');
                  }
                }}
                className="w-full md:w-auto"
              >
                <Save className="h-4 w-4 mr-2" />
                Salvar Preço do Gás
              </Button>
            </CardContent>
          </Card>

          <OTASection deviceUuid={firstDevice.device_uuid} />
        </>
      )}
    </div>
  );
}
