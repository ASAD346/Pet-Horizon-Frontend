import React, { useEffect, useId } from 'react';
import { Modal } from 'react-native';
import { registerOpenModal, ToastHost, unregisterOpenModal } from './ToastHost';

interface SafeModalProps {
  visible: boolean;
  onRequestClose?: () => void;
  children: React.ReactNode;
  transparent?: boolean;
  animationType?: 'none' | 'slide' | 'fade';
}

export function SafeModal({
  visible,
  onRequestClose,
  children,
  transparent = true,
  animationType = 'none',
}: SafeModalProps) {
  const modalId = useId();

  useEffect(() => {
    if (visible) {
      registerOpenModal(modalId);
      return () => unregisterOpenModal(modalId);
    }
    unregisterOpenModal(modalId);
    return undefined;
  }, [visible, modalId]);

  return (
    <Modal
      visible={visible}
      transparent={transparent}
      animationType={animationType}
      onRequestClose={onRequestClose}
    >
      {children}
      <ToastHost inModal modalId={modalId} />
    </Modal>
  );
}
