import { StarIcon } from './Icons';

/** Read-only star display. */
export function Stars({ value, size = 18 }: { value: number; size?: number }) {
  const rounded = Math.round(value);
  return (
    <span role="img" aria-label={`${value.toFixed(1).replace(/\.0$/, '')} out of 5 stars`} className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} width={size} height={size} filled={n <= rounded} className={n <= rounded ? 'text-accent' : 'text-text-secondary'} />
      ))}
    </span>
  );
}

interface InputProps {
  name: string;
  value: number;
  onChange: (stars: number) => void;
  errorId?: string;
}

/** Keyboard-friendly star input: a radio group (Tab in, arrow keys to change). */
export function StarRatingInput({ name, value, onChange, errorId }: InputProps) {
  return (
    <fieldset aria-describedby={errorId}>
      <legend className="text-sm font-bold">Your rating</legend>
      <div className="mt-3 flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className="peer sr-only"
            />
            <span className="sr-only">
              {n} {n === 1 ? 'star' : 'stars'}
            </span>
            <StarIcon
              width={32}
              height={32}
              filled={n <= value}
              className={`rounded-xs transition-colors duration-instant hover:text-text-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${
                n <= value ? 'text-accent' : 'text-text-secondary'
              }`}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
