import { CircleAlert } from 'lucide-react';

export default function ErrorText({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="mb-4 flex items-start gap-2 rounded-xl bg-danger/10 p-3 text-sm font-bold text-danger">
      <CircleAlert size={18} className="mt-px shrink-0" /> {children}
    </p>
  );
}
