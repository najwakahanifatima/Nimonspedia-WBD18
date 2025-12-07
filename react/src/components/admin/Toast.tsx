// Toast.tsx
import { useEffect } from 'react';

interface ToastProps {
  type: 'success' | 'danger';
  message: string;
  onClose: () => void;
  duration?: number; // in milliseconds, default 5000
}

export const Toast = ({ type, message, onClose, duration = 5000 }: ToastProps) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const getIconSrc = () => {
    return type === 'success' ? '/public/img/check-mark.svg' : '/public/img/cross.svg';
  };

  return (
    <div className={`custom-alert custom-alert-${type}`}>
      <img className="custom-alert-icon" src={getIconSrc()} alt={type} />
      <span className="custom-alert-message">{message}</span>
      <button className="custom-alert-close" onClick={onClose}>
        ×
      </button>
    </div>
  );
};