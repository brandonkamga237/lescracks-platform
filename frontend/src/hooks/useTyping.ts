import { useEffect, useState } from 'react';

const FIELD = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, select, [contenteditable=true]';

/**
 * True while a text field has focus. On a phone the keyboard then covers half the screen, and a
 * fixed bar above it would leave a sliver of page: the bar steps aside until the field is left.
 */
export function useTyping(): boolean {
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const onFocus = (event: FocusEvent) => setTyping(event.target instanceof Element && event.target.matches(FIELD));
    const onBlur = () => setTyping(false);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onBlur);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onBlur);
    };
  }, []);

  return typing;
}
