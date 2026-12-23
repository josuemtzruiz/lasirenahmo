import Modal from '@/components/ui/Modal';
import { formatDuration, formatPrice } from '@/lib/dates';
import type { Service } from '@/types';
import PhotoCarousel from './PhotoCarousel';

/** Fotos completas (sin recortar) y detalle de un servicio. */
export default function ServiceDetail({ service, photo, staffNames, selected, blocked, onToggle, onClose }: {
  service: Service; photo: number; staffNames: string[]; selected: boolean; blocked: boolean; onToggle: () => void; onClose: () => void;
}) {
  return (
    <Modal title={service.name} onClose={onClose} wide>
      {service.service_images.length > 0 && (
        <div className="relative -mx-5 -mt-5 mb-5 h-[56dvh] sm:-mx-6 sm:-mt-6">
          <PhotoCarousel photos={service.service_images} name={service.name} start={photo} whole />
        </div>
      )}
      <p className="text-xl font-bold">{formatDuration(service.duration_minutes)}{selected && ` · ${formatPrice(service.price)}`}</p>
      {service.description && <p className="mt-2 whitespace-pre-line text-lg">{service.description}</p>}
      <p className="mt-1 text-muted-foreground">Con {staffNames.join(' o ')}</p>
      <button type="button" disabled={blocked} onClick={() => { onToggle(); onClose(); }} className={`${selected ? 'btn-neutral' : 'btn-primary'} mt-5 min-h-14 w-full text-lg`}>
        {blocked ? 'Va en otra cita' : selected ? 'Quitar' : 'Elegir'}
      </button>
    </Modal>
  );
}
