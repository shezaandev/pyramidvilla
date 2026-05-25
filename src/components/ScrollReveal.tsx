import { useEffect, useRef, useState, ReactNode } from 'react';

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  durationMs?: number;
  yOffset?: number;
  key?: any;
}

export function ScrollReveal({
  children,
  className = '',
  delayMs = 0,
  durationMs = 600,
  yOffset = 30,
}: ScrollRevealProps) {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsIntersecting(true);
          // Once it triggers, we stop watching
          if (elementRef.current) {
            observer.unobserve(elementRef.current);
          }
        }
      },
      {
        threshold: 0.1, // Trigger when 10% or 20% in view
        rootMargin: '0px 0px -50px 0px'
      }
    );

    const currentRef = elementRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, []);

  const styles = {
    transitionProperty: 'opacity, transform',
    transitionDuration: `${durationMs}ms`,
    transitionDelay: `${delayMs}ms`,
    transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
    transform: isIntersecting ? 'translateY(0)' : `translateY(${yOffset}px)`,
    opacity: isIntersecting ? 1 : 0,
  };

  return (
    <div ref={elementRef} style={styles} className={className}>
      {children}
    </div>
  );
}

// Wrapper for staggered children animations
interface StaggerRevealProps {
  children: ReactNode[];
  className?: string;
  baseDelayMs?: number;
  staggerIntervalMs?: number;
}

export function StaggerReveal({
  children,
  className = '',
  baseDelayMs = 0,
  staggerIntervalMs = 150,
}: StaggerRevealProps) {
  return (
    <div className={className}>
      {children.map((child, index) => (
        <ScrollReveal
          key={index}
          delayMs={baseDelayMs + index * staggerIntervalMs}
        >
          {child}
        </ScrollReveal>
      ))}
    </div>
  );
}
