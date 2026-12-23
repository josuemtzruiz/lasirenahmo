import { ChevronLeft } from 'lucide-react';

export default function BackButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
    return (
        <button type="button" onClick={onClick} className="mx-auto mt-8 flex items-center gap-1 p-2 text-sm font-bold text-muted-foreground hover:text-primary">
            <ChevronLeft size={16} /> {children}
        </button>
    );
}
