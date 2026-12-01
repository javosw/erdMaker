import { useEffect, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { ADDED_NODE_PULSE_MS } from "../store/useUiStore";

interface AddNodeButtonProps {
  label: string;
  onAdd: () => string | null;
  onConfirmed?: (id: string) => void;
}

/**
 * Add button with an in-place confirmation. The icon and surface change for a
 * moment, but the label and dimensions stay the same so the inspector does not
 * reflow or change height.
 */
export function AddNodeButton({ label, onAdd, onConfirmed }: AddNodeButtonProps) {
  const [confirmed, setConfirmed] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const handleClick = () => {
    const id = onAdd();
    if (!id) return;
    setConfirmed(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setConfirmed(false);
      timer.current = null;
      onConfirmed?.(id);
    }, ADDED_NODE_PULSE_MS);
  };

  return (
    <button
      type="button"
      className={`button secondary add-node-button${confirmed ? " is-confirmed" : ""}`}
      onClick={handleClick}
    >
      {confirmed ? <Check size={15} /> : <Plus size={15} />}
      <span>{label}</span>
    </button>
  );
}
