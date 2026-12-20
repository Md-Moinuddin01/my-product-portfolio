import { useEffect, useState } from "react";

/**
 * Hook to detect if Developer / Dark Mode is active.
 * Reacts automatically to theme toggle, class changes, and initial localStorage.
 */
export function useIsDevMode() {
  const [isDevMode, setIsDevMode] = useState<boolean>(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.classList.contains("dark");
  });

  useEffect(() => {
    const updateMode = () => {
      setIsDevMode(document.documentElement.classList.contains("dark"));
    };

    updateMode();

    const observer = new MutationObserver(updateMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("storage", updateMode);

    return () => {
      observer.disconnect();
      window.removeEventListener("storage", updateMode);
    };
  }, []);

  return isDevMode;
}
