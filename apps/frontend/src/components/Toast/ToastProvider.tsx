import { AnimatePresence } from 'framer-motion';
import { createContext, useContext, useState, ReactNode, useRef } from 'react';
import { v4 as uuidV4 } from 'uuid';

import { Toast } from '.';

interface ToastContextType {
  showToast: (
    message: string,
    duration?: number,
    keepAlive?: boolean,
    toastName?: string,
  ) => string;
  dismissToast: (id: string) => void;
  dismissToastByName: (toastName: string) => void;
  setToastId: (key: string, id: string) => void;
  getToastId: (key: string) => string;
}

interface ToastData {
  id: string;
  message: string;
  duration?: number;
  keepAlive?: boolean;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

interface IToastProviderProps {
  children: ReactNode;
  className?: string;
}

export const ToastProvider = ({
  children,
  className = 'fixed bottom-10 translate-x-1/2 right-1/2',
}: IToastProviderProps) => {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const toastIdsRef = useRef<Record<string, string>>({});

  const showToast = (
    message: string,
    duration = 3000,
    keepAlive = false,
    toastName: string | undefined,
  ) => {
    const id = uuidV4();

    if (toastName) {
      toastIdsRef.current[toastName] = id;
    }

    setToasts((prev) => [
      ...prev,
      {
        id,
        message,
        duration,
        keepAlive,
      },
    ]);

    if (!keepAlive) {
      setTimeout(() => dismissToast(id), duration);
    }

    return id;
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };

  const dismissToastByName = (toastName: string) => {
    const toastId = getToastId(toastName);

    setToasts((prev) => prev.filter((toast) => toast.id !== toastId));
  };

  const setToastId = (key: string, id: string) => {
    toastIdsRef.current[key] = id;
  };

  const getToastId = (key: string) => {
    const { [key]: toastId, ...rest } = toastIdsRef.current;
    toastIdsRef.current = rest;
    return toastId;
  };

  return (
    <ToastContext.Provider
      value={{
        showToast,
        dismissToast,
        dismissToastByName,
        setToastId,
        getToastId,
      }}
    >
      {children}
      <div className={className}>
        <AnimatePresence>
          {toasts.map(({ id, message }) => (
            <Toast key={id} message={message} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within a ToastProvider');
  return context;
};
