export const installViewerProtections = ({ onWarning }) => {
  const blockInteraction = (event) => {
    event.preventDefault();
    onWarning?.("Copy, save, and context menu actions are disabled for protected content.");
  };

  const handleVisibility = () => {
    if (document.hidden) {
      onWarning?.("Protected viewer lost focus. Screen recording or screen sharing may violate policy.");
    }
  };

  document.addEventListener("contextmenu", blockInteraction);
  document.addEventListener("copy", blockInteraction);
  document.addEventListener("cut", blockInteraction);
  document.addEventListener("dragstart", blockInteraction);
  document.addEventListener("visibilitychange", handleVisibility);
  window.addEventListener("blur", handleVisibility);

  return () => {
    document.removeEventListener("contextmenu", blockInteraction);
    document.removeEventListener("copy", blockInteraction);
    document.removeEventListener("cut", blockInteraction);
    document.removeEventListener("dragstart", blockInteraction);
    document.removeEventListener("visibilitychange", handleVisibility);
    window.removeEventListener("blur", handleVisibility);
  };
};

export const formatRole = (role) => role.charAt(0).toUpperCase() + role.slice(1);

export const formatDateTime = (value) =>
  new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));

