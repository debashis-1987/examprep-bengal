"use client";

import type { ReactNode } from "react";

/**
 * A submit button that asks for confirmation before letting the surrounding
 * <form> submit. Used for destructive admin actions (delete / moderate).
 */
export function ConfirmButton({
  children,
  message,
  className,
}: {
  children: ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
