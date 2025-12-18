import { useState, useEffect } from 'react';
import { Upload, Rocket, Trash2, Download, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

interface Firmware {
  filename: string;
  size: number;
  uploadDate: string;
  url: string;
}

export default function OTAManager() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [firmwares, setFirmwares] = useState<Firmware[]>([]);
  const [deviceUuid, setDeviceUuid] = useState('550e8400-e29b-41d4-a716-446655440002');
  const [version, setVersion] = useState('');
  const [uploadedFirmwareUrl, setUploadedFirmwareUrl] = useState('');
  
  const { toast } = useToast();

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

  // Selecionar arquivo
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.bin')) {
        toast({
          title: 'Arquivo inválido',
          description: 'Apenas arquivos .bin são permitidos',
          variant: 'destructive',
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  // Upload do firmware
  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        title: 'Nenhum arquivo selecionado',
        description: 'Selecione um arquivo .bin primeiro',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('firmware', selectedFile);

      const response = await fetch(`${API_URL}/api/ota/upload`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        setUploadedFirmwareUrl(data.firmwareUrl);
        toast({
          title: 'Upload concluído!',
          description: `Firmware ${data.filename} enviado com sucesso`,
        });
        loadFirmwares();
      } else {
        throw new Error(data.error || 'Erro no upload');
      }
    } catch (error: any) {
      toast({
        title: 'Erro no upload',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  // Deploy OTA
  const handleDeploy = async (firmwareUrl?: string) => {
    const urlToUse = firmwareUrl || uploadedFirmwareUrl;

    if (!urlToUse) {
      toast({
        title: 'URL não disponível',
        description: 'Faça upload de um firmware primeiro',
        variant: 'destructive',
      });
      return;
    }

    if (!deviceUuid) {
      toast({
        title: 'UUID não informado',
        description: 'Informe o UUID do dispositivo',
        variant: 'destructive',
      });
      return;
    }

    setDeploying(true);

    try {
      const response = await fetch(`${API_URL}/api/ota/deploy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deviceUuid,
          firmwareUrl: urlToUse,
          version: version || 'unknown',
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: 'OTA iniciado!',
          description: `Comando enviado ao dispositivo ${deviceUuid}`,
        });
      } else {
        throw new Error(data.error || 'Erro no deploy');
      }
    } catch (error: any) {
      toast({
        title: 'Erro no deploy',
        description: error.message,
        variant: 'destructive',
      });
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
        toast({
          title: 'Firmware removido',
          description: `${filename} foi removido com sucesso`,
        });
        loadFirmwares();
      }
    } catch (error: any) {
      toast({
        title: 'Erro ao remover',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  // Carregar firmwares ao montar
  useEffect(() => {
    loadFirmwares();
  }, []);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Gerenciador OTA</h1>
        <p className="text-muted-foreground">
          Atualize o firmware dos dispositivos ESP32 remotamente
        </p>
      </div>

      {/* Upload de Firmware */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Upload de Firmware
          </CardTitle>
          <CardDescription>
            Selecione um arquivo .bin compilado do Arduino IDE
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="firmware-file">Arquivo .bin</Label>
            <Input
              id="firmware-file"
              type="file"
              accept=".bin"
              onChange={handleFileSelect}
              disabled={uploading}
            />
            {selectedFile && (
              <p className="text-sm text-muted-foreground">
                Arquivo selecionado: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
              </p>
            )}
          </div>

          <Button
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            className="w-full"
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

          {uploadedFirmwareUrl && (
            <Alert>
              <CheckCircle className="w-4 h-4" />
              <AlertDescription>
                <strong>Upload concluído!</strong>
                <br />
                URL: <code className="text-xs">{uploadedFirmwareUrl}</code>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Deploy OTA */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Rocket className="w-5 h-5" />
            Deploy OTA
          </CardTitle>
          <CardDescription>
            Envie o firmware para o dispositivo ESP32
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="device-uuid">UUID do Dispositivo</Label>
            <Input
              id="device-uuid"
              value={deviceUuid}
              onChange={(e) => setDeviceUuid(e.target.value)}
              placeholder="550e8400-e29b-41d4-a716-446655440002"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="version">Versão (opcional)</Label>
            <Input
              id="version"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="2.0.0"
            />
          </div>

          <Button
            onClick={() => handleDeploy()}
            disabled={!uploadedFirmwareUrl || deploying}
            className="w-full"
          >
            {deploying ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Enviando comando...
              </>
            ) : (
              <>
                <Rocket className="w-4 h-4 mr-2" />
                Iniciar Atualização OTA
              </>
            )}
          </Button>

          <Alert>
            <AlertCircle className="w-4 h-4" />
            <AlertDescription>
              O dispositivo irá baixar o firmware, instalar e reiniciar automaticamente.
              Acompanhe o progresso no Serial Monitor do ESP32.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      {/* Lista de Firmwares */}
      <Card>
        <CardHeader>
          <CardTitle>Firmwares Disponíveis</CardTitle>
          <CardDescription>
            Histórico de firmwares enviados
          </CardDescription>
        </CardHeader>
        <CardContent>
          {firmwares.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Nenhum firmware disponível
            </p>
          ) : (
            <div className="space-y-2">
              {firmwares.map((firmware) => (
                <div
                  key={firmware.filename}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <p className="font-medium">{firmware.filename}</p>
                    <p className="text-sm text-muted-foreground">
                      {(firmware.size / 1024).toFixed(2)} KB • {new Date(firmware.uploadDate).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDeploy(firmware.url)}
                    >
                      <Rocket className="w-4 h-4 mr-1" />
                      Deploy
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(firmware.url, '_blank')}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(firmware.filename)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
