import { useEffect, useState } from 'react';

interface ScrollChromeState {
  chromeVisible: boolean;
  isScrolled: boolean;
}

type Subscriber = (state: ScrollChromeState) => void;

const subscribers = new Set<Subscriber>();

let currentState: ScrollChromeState = {
  chromeVisible: true,
  isScrolled: false,
};

let lastY = 0;
let directionDelta = 0;
let lastDirection: 'up' | 'down' | null = null;
let rafId: number | null = null;
let listening = false;

function emit(next: ScrollChromeState) {
  if (
    next.chromeVisible === currentState.chromeVisible &&
    next.isScrolled === currentState.isScrolled
  ) {
    return;
  }
  currentState = next;
  subscribers.forEach((fn) => fn(currentState));
}

function updateFromScroll() {
  rafId = null;
  const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
  const delta = y - lastY;
  lastY = y;

  const isScrolled = y > 18;

  // Always show header & bottom bar near the top of the page
  if (y <= 64) {
    directionDelta = 0;
    lastDirection = null;
    emit({ chromeVisible: true, isScrolled });
    return;
  }

  if (Math.abs(delta) < 1) {
    emit({ chromeVisible: currentState.chromeVisible, isScrolled });
    return;
  }

  const direction: 'up' | 'down' = delta > 0 ? 'down' : 'up';
  if (direction !== lastDirection) {
    directionDelta = 0;
    lastDirection = direction;
  }
  directionDelta += Math.abs(delta);

  // Hide on intentional downward scroll past top threshold; reveal briskly on upward scroll
  if (direction === 'down' && y > 76 && directionDelta >= 12) {
    emit({ chromeVisible: false, isScrolled });
  } else if (direction === 'up' && directionDelta >= 8) {
    emit({ chromeVisible: true, isScrolled });
  } else {
    emit({ chromeVisible: currentState.chromeVisible, isScrolled });
  }
}

function handleScroll() {
  if (rafId !== null) return;
  rafId = window.requestAnimationFrame(updateFromScroll);
}

function handleRouteReset() {
  lastY = Math.max(0, window.scrollY || 0);
  directionDelta = 0;
  lastDirection = null;
  emit({ chromeVisible: true, isScrolled: lastY > 18 });
}

function ensureListeners() {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  lastY = Math.max(0, window.scrollY || 0);
  currentState = { chromeVisible: true, isScrolled: lastY > 18 };
  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('hashchange', handleRouteReset);
  window.addEventListener('popstate', handleRouteReset);
}

function cleanupListenersIfUnused() {
  if (!listening || subscribers.size > 0 || typeof window === 'undefined') return;
  listening = false;
  window.removeEventListener('scroll', handleScroll);
  window.removeEventListener('hashchange', handleRouteReset);
  window.removeEventListener('popstate', handleRouteReset);
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
}

/**
 * Shared scroll-direction hook that hides fixed top & bottom chrome while scrolling down
 * and smoothly reveals both bars as soon as the visitor scrolls back up.
 */
export function useScrollChromeVisibility(): ScrollChromeState {
  const [state, setState] = useState<ScrollChromeState>(() => {
    if (typeof window === 'undefined') return currentState;
    const y = Math.max(0, window.scrollY || 0);
    return { chromeVisible: currentState.chromeVisible, isScrolled: y > 18 };
  });

  useEffect(() => {
    ensureListeners();
    setState(currentState);
    subscribers.add(setState);
    return () => {
      subscribers.delete(setState);
      cleanupListenersIfUnused();
    };
  }, []);

  return state;
}
