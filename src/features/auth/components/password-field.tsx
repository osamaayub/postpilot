"use client";

import { useState } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons";

/** Password input with a show/hide button. `isNew` applies the sign-up rules and autocomplete. */
export function PasswordField({ label = "Password", isNew = false, defaultValue }: { label?: string; isNew?: boolean; defaultValue?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="mb-1.5 block text-sm font-medium">{label}</label>
      <div className="relative">
        <input id="password" name="password" type={show ? "text" : "password"} required minLength={isNew ? 8 : 1} maxLength={128} autoComplete={isNew ? "new-password" : "current-password"} defaultValue={defaultValue} placeholder={isNew ? "At least 8 characters" : "Your password"} className="input pr-11" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-ink">
          {show ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </div>
  );
}
