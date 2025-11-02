import { useEffect, useRef, useState, useCallback } from 'react';

interface ChartInteractionState {
  zoomLevel: number;
  panOffset: number;
  visibleRange: { start: number; end: number };
  isInteracting: boolean; // Flag para indicar se está interagindo
}

export function useChartInteraction(dataLength: number) {
  const [state, setState] = useState<ChartInteractionState>({
    zoomLevel: 1,
    panOffset: 0,
    visibleRange: { start: 0, end: dataLength },
    isInteracting: false,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>();
  const interactionTimeoutRef = useRef<NodeJS.Timeout>();
  const pendingUpdateRef = useRef<((prev: ChartInteractionState) => ChartInteractionState) | null>(null);

  // Usar requestAnimationFrame para garantir apenas 1 update por frame
  const scheduleUpdate = useCallback(() => {
    if (rafRef.current) {
      return; // Já tem um update agendado
    }

    rafRef.current = requestAnimationFrame(() => {
      if (pendingUpdateRef.current) {
        setState(pendingUpdateRef.current);
        pendingUpdateRef.current = null;
      }
      rafRef.current = undefined;
    });
  }, []);

  // Throttle para limitar atualizações
  const throttledSetState = useCallback((updater: (prev: ChartInteractionState) => ChartInteractionState) => {
    // Marcar como interagindo
    if (!state.isInteracting) {
      setState((prev) => ({ ...prev, isInteracting: true }));
    }

    // Limpar timeout anterior de "fim de interação"
    if (interactionTimeoutRef.current) {
      clearTimeout(interactionTimeoutRef.current);
    }

    // Marcar como não interagindo após 150ms sem movimento
    interactionTimeoutRef.current = setTimeout(() => {
      setState((prev) => ({ ...prev, isInteracting: false }));
    }, 150);

    // Armazenar o update pendente
    pendingUpdateRef.current = updater;
    
    // Agendar update no próximo frame
    scheduleUpdate();
  }, [scheduleUpdate, state.isInteracting]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      // Shift + Scroll = Pan horizontal
      if (e.shiftKey) {
        e.preventDefault();
        
        throttledSetState((prev) => {
          const panSpeed = 5;
          const direction = e.deltaY > 0 ? 1 : -1;
          const newOffset = prev.panOffset + direction * panSpeed;
          
          // Calcular novo range visível
          const visibleCount = Math.floor(dataLength / prev.zoomLevel);
          const maxOffset = Math.max(0, dataLength - visibleCount);
          const clampedOffset = Math.max(0, Math.min(newOffset, maxOffset));
          
          return {
            ...prev,
            panOffset: clampedOffset,
            visibleRange: {
              start: Math.floor(clampedOffset),
              end: Math.min(dataLength, Math.floor(clampedOffset + visibleCount)),
            },
          };
        });
      }
      // Ctrl + Scroll = Zoom
      else if (e.ctrlKey) {
        e.preventDefault();
        
        throttledSetState((prev) => {
          const zoomSpeed = 0.1;
          const direction = e.deltaY > 0 ? -1 : 1; // Invertido: scroll down = zoom out
          const newZoom = Math.max(0.5, Math.min(10, prev.zoomLevel + direction * zoomSpeed));
          
          // Calcular novo range visível mantendo o centro
          const visibleCount = Math.floor(dataLength / newZoom);
          const center = (prev.visibleRange.start + prev.visibleRange.end) / 2;
          const newStart = Math.max(0, Math.floor(center - visibleCount / 2));
          const newEnd = Math.min(dataLength, newStart + visibleCount);
          
          return {
            ...prev,
            zoomLevel: newZoom,
            visibleRange: { start: newStart, end: newEnd },
          };
        });
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('wheel', handleWheel);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      if (interactionTimeoutRef.current) {
        clearTimeout(interactionTimeoutRef.current);
      }
    };
  }, [dataLength, throttledSetState]);

  // Resetar quando o tamanho dos dados mudar
  useEffect(() => {
    setState({
      zoomLevel: 1,
      panOffset: 0,
      visibleRange: { start: 0, end: dataLength },
      isInteracting: false,
    });
  }, [dataLength]);

  const resetView = () => {
    setState({
      zoomLevel: 1,
      panOffset: 0,
      visibleRange: { start: 0, end: dataLength },
      isInteracting: false,
    });
  };

  return {
    containerRef,
    visibleRange: state.visibleRange,
    zoomLevel: state.zoomLevel,
    isInteracting: state.isInteracting,
    resetView,
  };
}
