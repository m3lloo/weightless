import { ArrowLeft } from "lucide-react";

export function BackLink({ to = "/", onClick, children = "Back" }: {
  to?: string;
  onClick?: () => void;
  children?: string;
}) {
  if (onClick) {
    return (
      <button type="button" className="back" onClick={onClick}>
        <ArrowLeft size={16} aria-hidden="true" /> {children}
      </button>
    );
  }
  return (
    <a className="back" href={`#${to}`}>
      <ArrowLeft size={16} aria-hidden="true" /> {children}
    </a>
  );
}
