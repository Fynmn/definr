// Mechanical key sounds for typing and clicking.
//
// The recording and its timings come from Keyb by @himanhacks
// (https://keyb.himan.me). public/sounds/keys.mp3 is their file in mono; each
// key owns a slice of it, so keep the timing if you ever convert it again.
import { useEffect } from "react";

const SOUND_URL = "/sounds/keys.mp3";
const VOLUME = 0.6;

// KeyboardEvent.code: [start of the press, its length], in milliseconds.
// The release follows straight after and lasts about 0.8 times as long.
const KEYS = {
  Escape: [9069, 115], F1: [2754, 104], F2: [3155, 99], F3: [3545, 103],
  F4: [3913, 100], F5: [4305, 96], F6: [4666, 103], F7: [5034, 110],
  F8: [5433, 103], F9: [7795, 109], F10: [6146, 105], F11: [7322, 97],
  F12: [7699, 98], F13: [2754, 104], Delete: [14199, 100], F14: [3155, 99],
  Backquote: [9069, 115], Digit1: [2280, 109], Digit2: [9444, 102], Digit3: [9833, 103],
  Digit4: [10185, 107], Digit5: [10551, 108], Digit6: [10899, 107], Digit7: [11282, 99],
  Digit8: [11623, 103], Digit9: [11976, 110], Digit0: [12337, 108], Minus: [12667, 107],
  Equal: [13058, 105], Backspace: [13765, 101], PageUp: [14522, 108], Tab: [15916, 97],
  KeyQ: [16284, 83], KeyW: [16637, 97], KeyE: [16964, 105], KeyR: [17275, 102],
  KeyT: [17613, 108], KeyY: [17957, 95], KeyU: [18301, 105], KeyI: [18643, 110],
  KeyO: [18994, 98], KeyP: [19331, 108], BracketLeft: [19671, 94], BracketRight: [20020, 96],
  Backslash: [20387, 97], PageDown: [14852, 93], CapsLock: [22560, 100], KeyA: [22869, 109],
  KeyS: [23237, 98], KeyD: [23586, 103], KeyF: [23898, 98], KeyG: [24237, 102],
  KeyH: [24550, 106], KeyJ: [24917, 103], KeyK: [25274, 102], KeyL: [25625, 101],
  Semicolon: [25989, 100], Quote: [26335, 99], Enter: [26703, 100], Home: [20766, 102],
  ShiftLeft: [28109, 99], KeyZ: [28550, 92], KeyX: [28855, 101], KeyC: [29557, 112],
  KeyV: [29557, 112], KeyB: [29909, 98], KeyN: [30252, 112], KeyM: [30605, 101],
  Comma: [30965, 117], Period: [31315, 97], Slash: [31659, 96], ShiftRight: [28109, 99],
  ArrowUp: [32429, 96], End: [21409, 83], ControlLeft: [8036, 92], AltLeft: [34551, 96],
  MetaLeft: [34551, 96], Space: [33857, 100], MetaRight: [34181, 97], Fn: [8036, 92],
  ControlRight: [8036, 92], ArrowLeft: [36907, 90], ArrowDown: [37267, 94], ArrowRight: [37586, 88],
  AltRight: [35878, 90],
};
const RELEASE = 0.8;
const ANY_KEY = "KeyF";
const ANY_BUTTON = "Space";

let recording;

// Decoding needs no permission to play, so the first key is never silent.
function loadRecording() {
  recording ??= fetch(SOUND_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`Key sounds: ${res.status}`);
      return res.arrayBuffer();
    })
    .then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data))
    .catch(() => {
      // Sound is a nicety. Try again next time it is switched on.
      recording = undefined;
    });
  return recording;
}

// Plays a key for every key press, and for every press on a link or button.
// A control can choose its key with data-key="KeyA".
export default function useKeySounds(enabled) {
  useEffect(() => {
    if (!enabled) return;

    let buffer;
    let context;
    let output;
    let stopped = false;
    const held = new Set();
    let pressed = null;

    loadRecording().then((decoded) => {
      if (!stopped) buffer = decoded;
    });

    const play = (code, phase) => {
      if (!buffer) return;
      // Browsers only allow this once the person has done something.
      if (!context) {
        context = new AudioContext();
        output = context.createGain();
        output.gain.value = VOLUME;
        output.connect(context.destination);
      }
      if (context.state === "suspended") context.resume();
      const [start, length] = KEYS[code] || KEYS[ANY_KEY];
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(output);
      if (phase === "down") source.start(0, start / 1000, length / 1000);
      else source.start(0, (start + length) / 1000, (length * RELEASE) / 1000);
    };

    const keyDown = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || held.has(e.code)) return;
      held.add(e.code);
      play(e.code, "down");
    };
    const keyUp = (e) => {
      // macOS sends no keyup for keys let go while Command is held.
      if (e.key === "Meta") held.clear();
      if (held.delete(e.code)) play(e.code, "up");
    };
    const pointerDown = (e) => {
      const control = e.button === 0 && e.target.closest?.("a, button");
      if (!control) return;
      pressed = control.dataset.key || ANY_BUTTON;
      play(pressed, "down");
    };
    const pointerUp = () => {
      if (pressed) play(pressed, "up");
      pressed = null;
    };
    const letGo = () => {
      held.clear();
      pressed = null;
    };

    const listeners = {
      keydown: keyDown,
      keyup: keyUp,
      pointerdown: pointerDown,
      pointerup: pointerUp,
      pointercancel: letGo,
      blur: letGo,
    };
    for (const [type, fn] of Object.entries(listeners)) {
      window.addEventListener(type, fn);
    }
    return () => {
      stopped = true;
      for (const [type, fn] of Object.entries(listeners)) {
        window.removeEventListener(type, fn);
      }
      context?.close();
    };
  }, [enabled]);
}
