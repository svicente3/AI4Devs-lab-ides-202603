import React, { useEffect, useState } from 'react';
import styles from './Snackbar.module.css';

export interface SnackbarProps {
  message: string;
  type: 'success' | 'error';
  duration?: number;
  onClose?: () => void;
}

export const Snackbar: React.FC<SnackbarProps> = ({
  message,
  type,
  duration = 3000,
  onClose,
}) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      onClose?.();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  if (!isVisible) return null;

  return (
    <div
      className={`${styles.snackbar} ${styles[type]}`}
      role="alert"
      aria-live="polite"
    >
      <span className={styles.message}>{message}</span>
    </div>
  );
};
