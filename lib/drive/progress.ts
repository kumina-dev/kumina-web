type Listener = (progress: number) => void;

let current = 0;
const listeners = new Set<Listener>();

export function getDriveProgress() {
  return current;
}

export function setDriveProgress(progress: number) {
  if (progress === current) return;
  current = progress;
  listeners.forEach((listener) => listener(progress));
}

export function subscribeDriveProgress(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
