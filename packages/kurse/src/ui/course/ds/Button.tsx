import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "normal" | "small" | "big";

interface Look {
  /** primary = gefüllt in Akzentfarbe (genau einer je Bildschirm); danger nur im Bestätigungsdialog */
  variant?: ButtonVariant;
  /** big (60 px) nur für den Schüler-Hauptknopf */
  size?: ButtonSize;
  /** volle Breite */
  block?: boolean;
  icon?: ReactNode;
}

export function buttonClass({ variant = "secondary", size = "normal", block = false }: Look, extra = ""): string {
  return ["ui-button", `ui-button--${variant}`, size !== "normal" && `ui-button--${size}`, block && "ui-button--block", extra].filter(Boolean).join(" ");
}

export const Button = forwardRef<HTMLButtonElement, Look & ButtonHTMLAttributes<HTMLButtonElement>>(function Button(
  { variant, size, block, icon, className, children, type = "button", ...rest }, ref,
) {
  return <button ref={ref} type={type} className={buttonClass({ variant, size, block }, className)} {...rest}>{icon}{children}</button>;
});

/** Knopf-Optik für einen Link (Navigation) */
export const ButtonLink = forwardRef<HTMLAnchorElement, Look & AnchorHTMLAttributes<HTMLAnchorElement>>(function ButtonLink(
  { variant, size, block, icon, className, children, ...rest }, ref,
) {
  return <a ref={ref} className={buttonClass({ variant, size, block }, className)} {...rest}>{icon}{children}</a>;
});

/** Tertiäre Aktion als unterstrichener Textknopf */
export const LinkButton = forwardRef<HTMLButtonElement, { muted?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>>(function LinkButton(
  { muted = false, className, type = "button", ...rest }, ref,
) {
  return <button ref={ref} type={type} className={"ui-link-button" + (muted ? " ui-link-button--muted" : "") + (className ? " " + className : "")} {...rest} />;
});

export const IconButton = forwardRef<HTMLButtonElement, { label: string } & ButtonHTMLAttributes<HTMLButtonElement>>(function IconButton(
  { label, className, type = "button", children, ...rest }, ref,
) {
  return <button ref={ref} type={type} className={"ui-icon-button" + (className ? " " + className : "")} aria-label={label} title={label} {...rest}>{children}</button>;
});
