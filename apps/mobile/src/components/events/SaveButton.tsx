import type { EditionCardRow } from '@impulsove/shared';
import { Bookmark } from 'lucide-react-native';
import { IconButton } from '@/components/ui';
import { useToast } from '@/components/feedback/Toast';
import { useFavorites } from '@/state/favorites';
import { useTheme } from '@/theme';

/** Guardar en "Mis Eventos" (local, sin cuenta). */
export function SaveButton({
  edition,
  appearance = 'glass',
  size = 40,
}: {
  edition: EditionCardRow;
  appearance?: 'glass' | 'surface';
  size?: number;
}) {
  const theme = useTheme();
  const toast = useToast();
  const { isSaved, toggle } = useFavorites();
  const saved = isSaved(edition.id);
  return (
    <IconButton
      icon={Bookmark}
      appearance={appearance}
      size={size}
      active={saved}
      activeColor={theme.colors.primary}
      accessibilityLabel={saved ? `Quitar ${edition.title} de Mis Eventos` : `Guardar ${edition.title} en Mis Eventos`}
      onPress={() => {
        const nowSaved = toggle(edition);
        toast(nowSaved ? 'Guardado en Mis Eventos' : 'Quitado de Mis Eventos', nowSaved ? 'success' : 'info');
      }}
    />
  );
}
