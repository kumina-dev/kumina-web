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

// The turn onto the side road: the scene registers how to animate it and the
// fork button asks for it. Without a scene (no WebGL) the turn is just a pause.
type TurnHandler = () => Promise<void>;
let turnHandler: TurnHandler | null = null;

export function setTurnHandler(handler: TurnHandler) {
  turnHandler = handler;
  return () => {
    if (turnHandler === handler) turnHandler = null;
  };
}

export function requestTurn(): Promise<void> {
  if (turnHandler) return turnHandler();
  return new Promise((resolve) => setTimeout(resolve, 450));
}
