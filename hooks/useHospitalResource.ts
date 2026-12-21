"use client";

import { useCallback } from "react";
import { useLocalStorageState } from "@/hooks/useLocalStorageState";

export function useHospitalResource<T extends { id: string }>(
  storageKey: string,
  initialData: T[]
) {
  const {
    value: items,
    setValue: setItems,
    resetValue: resetItems,
    isHydrated,
  } = useLocalStorageState<T[]>(storageKey, initialData);

  const addItem = useCallback(
    (newItem: T) => {
      setItems((prev) => [newItem, ...prev]);
    },
    [setItems]
  );

  const updateItem = useCallback(
    (id: string, patch: Partial<T>) => {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      );
    },
    [setItems]
  );

  const deleteItem = useCallback(
    (id: string) => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    },
    [setItems]
  );

  return {
    items,
    setItems,
    addItem,
    updateItem,
    deleteItem,
    resetItems,
    isHydrated,
  };
}
