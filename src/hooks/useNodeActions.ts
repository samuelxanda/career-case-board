import { useCallback } from 'react';
import { useBoardStore } from '../stores/boardStore';
import { useUiStore } from '../stores/uiStore';
import { useAuthStore } from '../stores/authStore';

export function useNodeActions(itemId: string) {
  const updateItem = useBoardStore((s) => s.updateItem);
  const deleteItem = useBoardStore((s) => s.deleteItem);
  const setSelectedItemId = useBoardStore((s) => s.setSelectedItemId);
  const addConnection = useBoardStore((s) => s.addConnection);
  const uploadItemPhoto = useBoardStore((s) => s.uploadItemPhoto);
  const setArmedPin = useUiStore((s) => s.setArmedPin);
  const setConnectMode = useUiStore((s) => s.setConnectMode);
  const userId = useAuthStore((s) => s.userId);

  const onPinClick = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      const { armedPinId, pendingRelType, pendingConfidence } = useUiStore.getState();

      // Always live — first pin arms, second connects. No mode toggle required.
      setConnectMode(true);

      if (armedPinId === null) {
        setArmedPin(itemId);
        return;
      }
      if (armedPinId === itemId) {
        setArmedPin(null);
        setConnectMode(false);
        return;
      }

      void addConnection(armedPinId, itemId, {
        relationshipType: pendingRelType,
        confidence: pendingConfidence,
      }).then(() => {
        setArmedPin(null);
        setConnectMode(false);
      });
    },
    [itemId, setArmedPin, setConnectMode, addConnection]
  );

  const onDelete = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      deleteItem(itemId);
    },
    [itemId, deleteItem]
  );

  const onSelect = useCallback(() => {
    if (useUiStore.getState().armedPinId) return;
    setSelectedItemId(itemId);
  }, [itemId, setSelectedItemId]);

  return { updateItem, onPinClick, onDelete, onSelect, uploadItemPhoto, userId };
}
