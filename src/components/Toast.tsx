import { useState, useEffect } from "react";

export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: string;
  text: string;
  type: ToastType;
}

let toastListeners: Array<(messages: ToastMessage[]) => void> = [];
let toasts: ToastMessage[] = [];

export const showToast = (text: string, type: ToastType = "success") => {
  const id = Math.random().toString(36).substring(2, 9);
  const newToast: ToastMessage = { id, text, type };
  toasts = [...toasts, newToast];
  toastListeners.forEach(listener => listener(toasts));

  setTimeout(() => {
    toasts = toasts.filter(t => t.id !== id);
    toastListeners.forEach(listener => listener(toasts));
  }, 4000);
};

export function ToastContainer() {
  const [messages, setMessages] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const handleUpdate = (newMessages: ToastMessage[]) => {
      setMessages(newMessages);
    };
    toastListeners.push(handleUpdate);
    setMessages(toasts);

    return () => {
      toastListeners = toastListeners.filter(listener => listener !== handleUpdate);
    };
  }, []);

  if (messages.length === 0) return null;

  return (
    <div id="toast-container" className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full">
      {messages.map((m) => (
        <div
          key={m.id}
          className={`flex items-center justify-between p-4 rounded-lg shadow-2xl border transition-all duration-300 animate-slide-in-right ${
            m.type === "success"
              ? "bg-[#160E08] border-[#E8A832] text-[#F0E8D8]"
              : m.type === "error"
              ? "bg-[#160E08] border-[#7A1C1C] text-[#F0E8D8]"
              : "bg-[#160E08] border-[#5A4A3A] text-[#F0E8D8]"
          }`}
          role="alert"
        >
          <div className="flex items-center gap-3">
            <span className={`w-2 h-2 rounded-full ${
              m.type === "success" 
                ? "bg-[#E8A832]" 
                : m.type === "error" 
                ? "bg-[#7A1C1C]" 
                : "bg-[#A89880]"
            }`} />
            <p className="text-sm font-sans tracking-wide">{m.text}</p>
          </div>
          <button
            onClick={() => {
              toasts = toasts.filter(t => t.id !== m.id);
              toastListeners.forEach(listener => listener(toasts));
            }}
            className="text-[#A89880] hover:text-[#F0E8D8] text-xs font-mono ml-4"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
