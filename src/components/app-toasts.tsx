import { useEffect } from "react";
import { Toaster, toast } from "sonner";

const pendingToast = "scribelog:success-after-navigation";

export function navigateWithSuccess(href: string, message: string) {
  try {
    window.sessionStorage.setItem(pendingToast, message);
  } catch {
    // Navigation still works when browser storage is unavailable.
  }
  window.location.replace(href);
}

export function AppToasts() {
  useEffect(() => {
    let message: string | null = null;
    try {
      message = window.sessionStorage.getItem(pendingToast);
      if (message) window.sessionStorage.removeItem(pendingToast);
    } catch {
      return;
    }
    if (message) toast.success(message);
  }, []);

  return <Toaster position="bottom-right" closeButton richColors visibleToasts={3} />;
}
