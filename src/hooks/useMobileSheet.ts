import { useCallback, useRef, useState } from 'react';
import type React from 'react';

export type SheetSize = 'peek' | 'half' | 'tall';

const MOBILE_BREAKPOINT = 1024;

export function useMobileSheet(initialSize: SheetSize = 'half') {
  const [sheetSize, setSheetSize] = useState<SheetSize>(initialSize);

  const headerTouchRef = useRef<{ startX: number; startY: number } | null>(null);
  const listTouchRef = useRef<{
    startX: number;
    startY: number;
    startScrollTop: number;
    handled: boolean;
  } | null>(null);

  const expandStep = useCallback(() => {
    setSheetSize((prev) => (prev === 'peek' ? 'half' : 'tall'));
  }, []);

  const collapseStep = useCallback(() => {
    setSheetSize((prev) => (prev === 'tall' ? 'half' : 'peek'));
  }, []);

  const heightClass =
    sheetSize === 'peek'
      ? 'h-auto'
      : sheetSize === 'tall'
        ? 'h-[80dvh]'
        : 'h-[50dvh]';

  const headerTouchHandlers = {
    onTouchStart: (e: React.TouchEvent) => {
      if (window.innerWidth >= MOBILE_BREAKPOINT) return;
      const t = e.touches[0];
      if (!t) return;
      headerTouchRef.current = { startX: t.clientX, startY: t.clientY };
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (window.innerWidth >= MOBILE_BREAKPOINT || !headerTouchRef.current) return;
      const t = e.changedTouches[0];
      const { startX, startY } = headerTouchRef.current;
      headerTouchRef.current = null;
      if (!t) return;
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (Math.abs(dx) > Math.abs(dy)) return;
      if (dy < -24) {
        expandStep();
      } else if (dy > 24) {
        collapseStep();
      }
    },
  };

  const listTouchHandlers = {
    onTouchStart: (e: React.TouchEvent<HTMLDivElement>) => {
      if (window.innerWidth >= MOBILE_BREAKPOINT) return;
      const t = e.touches[0];
      if (!t) return;
      listTouchRef.current = {
        startX: t.clientX,
        startY: t.clientY,
        startScrollTop: e.currentTarget.scrollTop,
        handled: false,
      };
    },
    onTouchMove: (e: React.TouchEvent<HTMLDivElement>) => {
      if (window.innerWidth >= MOBILE_BREAKPOINT || !listTouchRef.current) return;
      const st = listTouchRef.current;
      if (st.handled) return;
      const t = e.touches[0];
      if (!t) return;
      const dx = t.clientX - st.startX;
      const dy = t.clientY - st.startY;
      if (Math.abs(dx) > Math.abs(dy)) return;
      if (sheetSize === 'half' && dy < -36 && e.currentTarget.scrollTop > 18) {
        setSheetSize('tall');
        st.handled = true;
      }
    },
    onTouchEnd: (e: React.TouchEvent<HTMLDivElement>) => {
      if (window.innerWidth >= MOBILE_BREAKPOINT || !listTouchRef.current) return;
      const st = listTouchRef.current;
      listTouchRef.current = null;
      if (st.handled) return;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - st.startX;
      const dy = t.clientY - st.startY;
      if (Math.abs(dx) > Math.abs(dy)) return;
      const el = e.currentTarget;
      if (st.startScrollTop <= 2 && el.scrollTop <= 2 && dy > 52) {
        collapseStep();
      } else if (sheetSize === 'half' && el.scrollHeight <= el.clientHeight + 8 && dy < -42) {
        setSheetSize('tall');
      }
    },
  };

  return {
    sheetSize,
    setSheetSize,
    expandStep,
    collapseStep,
    heightClass,
    headerTouchHandlers,
    listTouchHandlers,
  };
}
