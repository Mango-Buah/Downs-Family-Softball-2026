import { clsx } from "clsx";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export function Field({ label, hint, className, ...props }: Props) {
  return (
    <label className="block">
      <span className="text-sm font-bold text-slate-700">{label}</span>
      <input
        className={clsx(
          "mt-2 w-full rounded border border-slate-300 bg-white px-3 py-3 text-ink outline-none ring-score/25 transition focus:border-score focus:ring-4",
          className
        )}
        {...props}
      />
      {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}
