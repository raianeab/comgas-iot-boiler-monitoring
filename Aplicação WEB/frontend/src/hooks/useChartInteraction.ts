import { useEffect, useRef, useState, useCallback } from 'react';

interface ChartInteractionState {
  zoomLevel: number;
  panOffset: number;
  visibleRange: { start: number; end: number };
  isInteracting: boolean; // Flag para indicar se está interagindo
  isMobile: boolean;
}

export function useChartInteraction(dataLength: number) {
  // Detectar se é mobile
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  
  // Zoom inicial maior em mobile para melhor visualização
  const initialZoom = isMobile ? 3 : 1;
  
  const [state, setState] = useState<ChartInteractionState>({
    zoomLevel: initialZoom,
    panOffset: 0,
    visibleRange: { 
      start: 0, 
      end: isMobile ? Math.floor(dataLength / initialZoom) : dataLength 
    },
    isInteracting: false,
    isMobile,
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>();
  const interactionTimeoutRef = useRef<NodeJS.Timeout>();
  const pendingUpdateRef = useRef<((prev: ChartInteractionState) => ChartInteractionState) | null>(null);
  const isInteractingRef = useRef(false); // Ref para rastrear interação sem causar re-renders
  
  // Para touch gestures
  const touchStartRef = useRef<{ x: number; time: number } | null>(null);
  const lastTouchRef = useRef<{ x: number; time: number } | null>(null);
  const pinchStartRef = useRef<{ distance: number } | null>(null);

  // Usar requestAnimationFrame para garantir apenas 1 update por frame
  const scheduleUpdate = useCallback(() => {
    if (rafRef.current) {
      return; // Já tem um update agendado
    }

    rafRef.current = requestAnimationFrame(() => {
      const updater = pendingUpdateRef.current;
      if (typeof updater === 'function') {
        // Usar função para acessar o estado atual (evita closure stale)
        setState((currentState) => {
          const newState = updater(currentState);
          isInteractingRef.current = newState.isInteracting;
          pendingUpdateRef.current = null;
          return newState;
        });
      } else {
        // Limpar valor inválido
        pendingUpdateRef.current = null;
      }
      rafRef.current = undefined;
    });
  }, []);

  // Throttle para limitar atualizações - removido dependência de state.isInteracting
  const throttledSetState = useCallback((updater: (prev: ChartInteractionState) => ChartInteractionState) => {
    // Marcar como interagindo usando ref (não causa re-render)
    if (!isInteractingRef.current) {
      isInteractingRef.current = true;
      setState((prev) => ({ ...prev, isInteracting: true }));
    }

    // Limpar timeout anterior de "fim de interação"
    if (interactionTimeoutRef.current) {
      clearTimeout(interactionTimeoutRef.current);
    }

    // Marcar como não interagindo após 200ms sem movimento (aumentado para mais suavidade)
    interactionTimeoutRef.current = setTimeout(() => {
      isInteractingRef.current = false;
      setState((prev) => ({ ...prev, isInteracting: false }));
    }, 200);

    // Armazenar o update pendente (combinar com update anterior se existir)
    const currentPending = pendingUpdateRef.current;
    if (typeof currentPending === 'function') {
      // Combinar updates pendentes para evitar perda de dados
      pendingUpdateRef.current = (prev) => updater(currentPending(prev));
    } else {
      pendingUpdateRef.current = updater;
    }
    
    // Agendar update no próximo frame
    scheduleUpdate();
  }, [scheduleUpdate]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      // Shift + Scroll = Pan horizontal
      if (e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        
        throttledSetState((prev) => {
          // Usar deltaY diretamente para melhor responsividade
          const panSpeed = Math.abs(e.deltaY) * 0.5; // Mais suave e responsivo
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
            isInteracting: true,
          };
        });
      }
      // Ctrl + Scroll = Zoom
      else if (e.ctrlKey || e.metaKey) { // Suporta Cmd no Mac
        e.preventDefault();
        e.stopPropagation();
        
        throttledSetState((prev) => {
          // Zoom mais suave e responsivo
          const zoomSpeed = Math.abs(e.deltaY) * 0.01; // Ajustado para melhor controle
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
            isInteracting: true,
          };
        });
      }
    };

    // Touch handlers para mobile
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        touchStartRef.current = { x: touch.clientX, time: Date.now() };
        lastTouchRef.current = { x: touch.clientX, time: Date.now() };
        pinchStartRef.current = null;
      } else if (e.touches.length === 2) {
        const [t1, t2] = e.touches;
        const dx = t1.clientX - t2.clientX;
        const dy = t1.clientY - t2.clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        pinchStartRef.current = { distance: dist };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartRef.current) {
        e.preventDefault();
        const [t1, t2] = e.touches;
        const dx = t1.clientX - t2.clientX;
        const dy = t1.clientY - t2.clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const startDist = pinchStartRef.current.distance;
        const scaleDelta = (dist - startDist) / Math.max(1, startDist);
        throttledSetState((prev) => {
          const zoomSpeed = 2;
          const newZoom = Math.max(0.5, Math.min(10, prev.zoomLevel * (1 + scaleDelta * zoomSpeed)));
          const visibleCount = Math.floor(dataLength / newZoom);
          const center = (prev.visibleRange.start + prev.visibleRange.end) / 2;
          const newStart = Math.max(0, Math.floor(center - visibleCount / 2));
          const newEnd = Math.min(dataLength, newStart + visibleCount);
          return { ...prev, zoomLevel: newZoom, visibleRange: { start: newStart, end: newEnd }, isInteracting: true };
        });
        pinchStartRef.current = { distance: dist };
        return;
      }
      if (e.touches.length === 1 && touchStartRef.current && lastTouchRef.current) {
        e.preventDefault(); // Prevenir scroll da página
        
        const touch = e.touches[0];
        const deltaX = lastTouchRef.current.x - touch.clientX;
        lastTouchRef.current = { x: touch.clientX, time: Date.now() };
        
        throttledSetState((prev) => {
          // Sensibilidade do pan em mobile
          const panSpeed = prev.isMobile ? 0.5 : 1;
          const panDelta = deltaX * panSpeed;
          
          const visibleCount = Math.floor(dataLength / prev.zoomLevel);
          const maxOffset = Math.max(0, dataLength - visibleCount);
          const newOffset = Math.max(0, Math.min(prev.panOffset + panDelta, maxOffset));
          
          return {
            ...prev,
            panOffset: newOffset,
            visibleRange: {
              start: Math.floor(newOffset),
              end: Math.min(dataLength, Math.floor(newOffset + visibleCount)),
            },
          };
        });
      }
    };

    const handleTouchEnd = () => {
      touchStartRef.current = null;
      lastTouchRef.current = null;
      pinchStartRef.current = null;
    };

    // Usar capture phase para interceptar eventos antes de propagar
    container.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    
    // Adicionar touch listeners apenas em mobile
    if (isMobile) {
      container.addEventListener('touchstart', handleTouchStart, { passive: false });
      container.addEventListener('touchmove', handleTouchMove, { passive: false });
      container.addEventListener('touchend', handleTouchEnd);
      container.addEventListener('touchcancel', handleTouchEnd);
    }

    return () => {
      container.removeEventListener('wheel', handleWheel, { capture: true });
      
      if (isMobile) {
        container.removeEventListener('touchstart', handleTouchStart);
        container.removeEventListener('touchmove', handleTouchMove);
        container.removeEventListener('touchend', handleTouchEnd);
        container.removeEventListener('touchcancel', handleTouchEnd);
      }
      
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
      if (interactionTimeoutRef.current) {
        clearTimeout(interactionTimeoutRef.current);
      }
    };
  }, [dataLength, throttledSetState, isMobile]);

  // Resetar quando o tamanho dos dados mudar
  useEffect(() => {
    const zoom = isMobile ? 3 : 1;
    setState({
      zoomLevel: zoom,
      panOffset: 0,
      visibleRange: { 
        start: 0, 
        end: isMobile ? Math.floor(dataLength / zoom) : dataLength 
      },
      isInteracting: false,
      isMobile,
    });
  }, [dataLength, isMobile]);

  const resetView = () => {
    const zoom = isMobile ? 3 : 1;
    setState({
      zoomLevel: zoom,
      panOffset: 0,
      visibleRange: { 
        start: 0, 
        end: isMobile ? Math.floor(dataLength / zoom) : dataLength 
      },
      isInteracting: false,
      isMobile,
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
