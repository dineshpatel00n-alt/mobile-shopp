import { useState, useEffect, useRef } from 'react';
import { motion, useSpring, useTransform } from 'framer-motion';

export function NumberTicker({ value, format }: { value: number; format?: (n: number) => string }) {
  const spring = useSpring(value, { stiffness: 80, damping: 20 });
  const [display, setDisplay] = useState(value);
  const prev = useRef(value);

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    const unsub = spring.on('change', (v) => setDisplay(v));
    return unsub;
  }, [spring]);

  useEffect(() => {
    prev.current = value;
  }, [value]);

  return <span>{format ? format(display) : Math.round(display).toLocaleString('en-IN')}</span>;
}

export function INRTicker({ value }: { value: number }) {
  return <NumberTicker value={value} format={(n) => '₹' + Math.round(n).toLocaleString('en-IN')} />;
}
