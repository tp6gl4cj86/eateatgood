import { useEffect, useState } from 'react';

/**
 * Scroll reveal for elements with the `.reveal` class.
 *
 * Elements start transparent / slightly low (see index.css) and ease in
 * once when they enter the viewport. Re-run by changing `dep` — for
 * example when the active tab changes and a new set of elements mounts.
 * Respects browsers without IntersectionObserver by showing everything.
 */
export function useReveal(dep: unknown) {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll('.reveal'));
    if (elements.length === 0) {
      return;
    }
    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [dep]);
}

/* Animate-once gate: keys are remembered for the whole session (module
   scope, so they survive tab switches and component remounts). The first
   time a key is rendered, useSeenOnce returns false and the entrance
   animation runs; every later return to that tab / day returns true, so
   switching back does NOT re-trigger all the card animations. */
const seenKeys = new Set<string>();

export function useSeenOnce(key: string): boolean {
  const [seen] = useState(() => seenKeys.has(key));
  useEffect(() => {
    seenKeys.add(key);
  }, [key]);
  return seen;
}
