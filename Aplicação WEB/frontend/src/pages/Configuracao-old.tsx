import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { deviceInfo, deviceParameters } from "@/data/mockData";
import { Wifi, WifiOff, Settings, Upload } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export default function Configuracao() {
  const { user } = useAuth();
  const [parameters, setParameters] = useState(deviceParameters);
  const [otaStatus, setOtaStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");

  const handleSaveParameters = () => {
    toast.success("Configurações salvas com sucesso!");
  };

  const handleOtaUpdate = () => {
    setOtaStatus("uploading");
    // Simulação de upload
    setTimeout(() => {
      setOtaStatus("success");
      toast.success("Atualização OTA concluída com sucesso!");
      setTimeout(() => setOtaStatus("idle"), 3000);
    }, 3000);
  };

  const isEngenheiro = user?.role === "engenheiro";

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
            Status do Dispositivo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label className="text-muted-foreground">ID do Dispositivo</Label>
                <p className="text-lg font-mono">{deviceInfo.id}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Endereço MAC</Label>
                <p className="text-lg font-mono">{deviceInfo.macAddress}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <Label className="text-muted-foreground">Versão do Firmware</Label>
                <p className="text-lg font-mono">{deviceInfo.firmwareVersion}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Status</Label>
                <div className="flex items-center gap-2 mt-1">
                  {deviceInfo.online ? (
                    <>
                      <Wifi className="h-5 w-5 text-success" />
                      <Badge className="bg-success text-success-foreground">
                        Online
                      </Badge>
                    </>
                  ) : (
                    <>
                      <WifiOff className="h-5 w-5 text-destructive" />
                      <Badge variant="destructive">Offline</Badge>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {isEngenheiro && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Parâmetros do Sistema</CardTitle>
              <CardDescription>
                Configure os parâmetros de operação do dispositivo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="efficiency">Eficiência da Caldeira (%)</Label>
                  <Input
                    id="efficiency"
                    type="number"
                    value={parameters.efficiency}
                    onChange={(e) =>
                      setParameters({ ...parameters, efficiency: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gasPower">Poder Calorífico do Gás (kWh/m³)</Label>
                  <Input
                    id="gasPower"
                    type="number"
                    step="0.1"
                    value={parameters.gasPower}
                    onChange={(e) =>
                      setParameters({ ...parameters, gasPower: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="readingInterval">Intervalo de Leitura (segundos)</Label>
                  <Input
                    id="readingInterval"
                    type="number"
                    value={parameters.readingInterval}
                    onChange={(e) =>
                      setParameters({ ...parameters, readingInterval: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sendingInterval">Intervalo de Envio (segundos)</Label>
                  <Input
                    id="sendingInterval"
                    type="number"
                    value={parameters.sendingInterval}
                    onChange={(e) =>
                      setParameters({ ...parameters, sendingInterval: Number(e.target.value) })
                    }
                  />
                </div>
              </div>
              <div className="mt-6">
                <Button onClick={handleSaveParameters}>
                  Salvar Configurações
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Atualização OTA
              </CardTitle>
              <CardDescription>
                Faça upload de uma nova versão do firmware
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="firmware">Arquivo de Firmware</Label>
                <Input
                  id="firmware"
                  type="file"
                  accept=".bin"
                  disabled={otaStatus === "uploading"}
                />
              </div>
              <div className="flex items-center gap-4">
                <Button
                  onClick={handleOtaUpdate}
                  disabled={otaStatus === "uploading"}
                >
                  {otaStatus === "uploading" ? "Enviando..." : "Iniciar Atualização"}
                </Button>
                {otaStatus === "uploading" && (
                  <Badge variant="secondary">Em andamento...</Badge>
                )}
                {otaStatus === "success" && (
                  <Badge className="bg-success text-success-foreground">
                    Concluída
                  </Badge>
                )}
                {otaStatus === "error" && (
                  <Badge variant="destructive">Falha</Badge>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {!isEngenheiro && (
        <Card>
          <CardHeader>
            <CardTitle>Acesso Limitado</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Você não tem permissão para alterar configurações técnicas do dispositivo.
              Entre em contato com um engenheiro da Comgás para assistência.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
