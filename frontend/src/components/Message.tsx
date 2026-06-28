/*
 * Tiny reusable success/error/info banner.
 * Renders nothing when there's no text, so callers can always include it.
 */
export type MessageType = "success" | "error" | "info";

const STYLES: Record<MessageType, string> = {
  success: "bg-green-50 text-green-800 border-green-300",
  error: "bg-red-50 text-red-800 border-red-300",
  info: "bg-blue-50 text-blue-800 border-blue-300",
};

interface MessageProps {
  type?: MessageType;
  text?: string;
  onClose?: () => void;
}

export default function Message({ type = "info", text, onClose }: MessageProps) {
  if (!text) return null;

  return (
    <div
      className={`border px-4 py-2 rounded mb-4 text-sm flex justify-between items-center ${STYLES[type]}`}
    >
      <span>{text}</span>
      {onClose && (
        <button onClick={onClose} className="ml-4 font-bold leading-none">
          ×
        </button>
      )}
    </div>
  );
}
