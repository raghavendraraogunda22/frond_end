"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readStorage, writeStorage } from "@/utils/storage";

export function useLocalStorageState<T>(key: string, defaultValue: T) {
  const [value, setValue] = useState<T>(defaultValue);
  const [isHydrated, setIsHydrated] = useState(false);
  const defaultRef = useRef(defaultValue);

  useEffect(() => {
    defaultRef.current = defaultValue;
  }, [defaultValue]);

  useEffect(() => {
    const stored = readStorage<T>(key, defaultRef.current);
    setValue(stored);
    setIsHydrated(true);

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === key) {
        const next = readStorage<T>(key, defaultRef.current);
        setValue(next);
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [key]);

  const setStoredValue = useCallback(
    (updater: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const next =
          typeof updater === "function"
            ? (updater as (prevState: T) => T)(prev)
            : updater;
        writeStorage(key, next);
        return next;
      });
    },
    [key]
  );

  const resetValue = useCallback(() => {
    setValue(defaultRef.current);
    writeStorage(key, defaultRef.current);
  }, [key]);

  return {
    value,
    setValue: setStoredValue,
    resetValue,
    isHydrated,
  };
}
