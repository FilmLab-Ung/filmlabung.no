// Angre and Gjør om (undo and redo) in Klipperommet, for one page: each step holds the state from before it (back) or after it
// (forth), with whatever the room keeps beside it (what was done, in her words; which panel to show). A step undone can be done
// again until something new is done. At most MOST steps back: the oldest is let go.
const MOST = 100;

export function history<S, Step extends { state: S }>() {
  const back: Step[] = [], forth: Step[] = [];
  // From one list to the other: the step comes back with the state it leads to, and goes on the other list with the state now
  const swap = (from: Step[], to: Step[], now: S) => {
    const step = from.pop();
    if (step) to.push({ ...step, state: now });
    return step;
  };
  return {
    did(step: Step) {
      back.push(step);
      if (back.length > MOST) back.shift();
      forth.length = 0;
    },
    undo: (now: S) => swap(back, forth, now),
    redo: (now: S) => swap(forth, back, now),
    get canUndo() { return back.length > 0; },
    get canRedo() { return forth.length > 0; },
  };
}
