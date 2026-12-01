import type { ReactNode } from "react";
import { useStaggerIn } from "../lib/anim";

interface Option<T extends string> {
  value: T;
  sub: string;
  icon: ReactNode;
}

interface Props<T extends string> {
  options: Option<T>[];
  onPick: (value: T) => void;
  disabled?: boolean;
}

export function OptionList<T extends string>({ options, onPick, disabled }: Props<T>) {
  const list = useStaggerIn<HTMLUListElement>("li");
  return (
    <ul className="options" ref={list}>
      {options.map((o) => (
        <li key={o.value}>
          <button type="button" className="option" disabled={disabled} onClick={() => onPick(o.value)}>
            <span className="option__icon" aria-hidden="true">{o.icon}</span>
            <span className="option__label">{o.value}</span>
            <span className="option__sub">{o.sub}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
