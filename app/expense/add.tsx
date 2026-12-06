import React, { useEffect } from 'react';
import { useDebouncedRouter } from '@/hooks/useDebounce';
import { AddExpenseView } from '@/components/expense';
import { useAuth } from '@/hooks/useAuth';
import { useActivePet } from '@/hooks/useActivePet';
import { useBudget } from '@/hooks/useBudget';
import { usePetPermissions } from '@/hooks/usePetPermissions';
import { useToast } from '@/hooks/useToast';
import { useQueryClient } from '@tanstack/react-query';

export default function AddExpenseScreen() {
  const router = useDebouncedRouter();
  const queryClient = useQueryClient();
  const { token, user } = useAuth();
  const { pet } = useActivePet(token);
  const { budget } = useBudget(token, pet?._id);
  const { canEditExpenses } = usePetPermissions(token, pet, user?._id);
  const { showToast } = useToast();

  useEffect(() => {
    if (pet && !canEditExpenses) {
      showToast('You do not have permission to add expenses for this pet.');
      router.back();
    }
  }, [pet, canEditExpenses, router, showToast]);

  if (pet && !canEditExpenses) {
    return null;
  }

  const isPremium = user?.premiumStatus === 'premium';

  return (
    <AddExpenseView
      visible={true}
      petId={pet?._id ?? null}
      token={token}
      isPremium={isPremium}
      hasBudget={budget.hasBudget}
      budgetRemaining={budget.remaining}
      onClose={() => router.back()}
      onSaved={() => {
        void queryClient.resetQueries({ queryKey: ['expenses'] });
        void queryClient.resetQueries({ queryKey: ['budget'] });
        router.back();
      }}
    />
  );
}
