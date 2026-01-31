import threading
import time
from typing import Callable, Set

from pynput import keyboard


def register_global_hotkey(on_start: Callable[[], None], on_stop: Callable[[], None]) -> None:
    """
    Ctrl+Space toggle listener for Windows with debouncing and thread safety.
    Press once to start, press again to stop.

    Ctrl+Space follows the push-to-talk convention used by Zoom, Teams, and other voice apps.

    Features:
    - Proper key state tracking (fixes KeyCode comparison bug)
    - 200ms debouncing to prevent accidental double-triggers
    - Thread-safe state management with Lock
    - Background thread for on_stop() to avoid blocking the listener
    """
    state = {"recording": False}
    state_lock = threading.Lock()
    pressed_keys: Set = set()
    last_toggle_time = {"time": 0.0}
    DEBOUNCE_MS = 200

    def run_in_background(callback: Callable[[], None]) -> None:
        """Run a callback in a background daemon thread to avoid blocking the listener."""

        def _run():
            try:
                callback()
            except Exception as exc:
                print(f"[hotkeys] error in background thread: {exc}")

        thread = threading.Thread(target=_run, daemon=True)
        thread.start()

    def on_press(key):
        try:
            pressed_keys.add(key)

            # Check if Ctrl+Space is pressed
            has_ctrl = keyboard.Key.ctrl_l in pressed_keys or keyboard.Key.ctrl_r in pressed_keys
            has_space = keyboard.Key.space in pressed_keys

            if has_ctrl and has_space:
                # Debounce: ignore if pressed within 200ms of last toggle
                current_time = time.time()
                if current_time - last_toggle_time["time"] < DEBOUNCE_MS / 1000.0:
                    return

                last_toggle_time["time"] = current_time

                # Thread-safe state toggle
                with state_lock:
                    if not state["recording"]:
                        state["recording"] = True
                        on_start()
                    else:
                        state["recording"] = False
                        # Run on_stop in background to avoid blocking the listener
                        run_in_background(on_stop)
        except Exception as exc:
            print(f"[hotkeys] error: {exc}")

    def on_release(key):
        try:
            pressed_keys.discard(key)
        except Exception:
            pass

    try:
        with keyboard.Listener(on_press=on_press, on_release=on_release) as listener:
            listener.join()
    except Exception as exc:
        print(f"[hotkeys] listener error: {exc}")
