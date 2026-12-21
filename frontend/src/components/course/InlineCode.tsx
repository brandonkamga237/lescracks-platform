import { Fragment } from 'react';

interface InlineCodeProps {
  text: string;
}

/** An answer is plain text, except that what sits between backticks is code: a command reads as a command. */
export default function InlineCode({ text }: InlineCodeProps) {
  return (
    <>
      {text.split('`').map((part, index) => (
        // The odd pieces are the ones between a pair of backticks.
        index % 2 === 1
          ? <code key={index} className="rounded bg-noir-700 px-1.5 py-0.5 font-mono text-[0.85em] text-t1">{part}</code>
          : <Fragment key={index}>{part}</Fragment>
      ))}
    </>
  );
}
