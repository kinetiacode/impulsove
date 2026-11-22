import { CloudOff, RefreshCw, Wrench } from 'lucide-react-native';
import { EmptyState } from '@/components/ui';
import { DataError } from '@/data';

/** Error de carga con salida clara: reintentar (red) o explicar la configuración (dev). */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const isConfig = error instanceof DataError && error.code === 'config';
  if (isConfig) {
    return (
      <EmptyState
        icon={Wrench}
        title="Falta configurar el servidor"
        body="Esta versión no tiene conexión con la base de datos. Vuelve a intentarlo más tarde."
        action={{ label: 'Reintentar', icon: RefreshCw, onPress: onRetry }}
      />
    );
  }
  return (
    <EmptyState
      icon={CloudOff}
      title="Sin conexión"
      body="No pudimos cargar los eventos. Revisa tus datos móviles o Wi-Fi e inténtalo de nuevo."
      action={{ label: 'Reintentar', icon: RefreshCw, onPress: onRetry }}
    />
  );
}
