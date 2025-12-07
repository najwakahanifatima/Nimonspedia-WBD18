import { useEffect } from 'react';

interface ToastProps {
  type: 'success' | 'danger';
  message: string;
  onClose: () => void;
  duration?: number;
}

export const Toast = ({ type, message, onClose, duration = 2000 }: ToastProps) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const getIconSrc = () => {
    return type === 'success' ? '/public/img/check-mark.svg' : '/public/img/cross.svg';
  };

  const colorClasses = type === 'success'
    ? 'bg-green-50 text-green-800 border-l-green-800'
    : 'bg-red-50 text-red-800 border-l-red-800';

  return (
    <div className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-[9999] flex items-center px-4 py-4 rounded-lg text-base min-w-[260px] max-w-[90vw] shadow-md border-l-8 ${colorClasses}`}>
      <img className="w-6 h-6 mr-3 object-contain" src={getIconSrc()} alt={type} />
      <span className="flex-1 whitespace-pre-line">{message}</span>
      <button 
        className="ml-3 bg-transparent border-none text-current text-xl opacity-70 hover:opacity-100 cursor-pointer"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  );
};