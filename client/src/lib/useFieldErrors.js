import { useState } from 'react';

// Ties a form's error banner to the inputs the server rejected (FEAT-091,
// WCAG 3.3.1 / 4.1.2): those inputs get aria-invalid and point at the
// banner with aria-describedby, so a screen reader names the problem when
// the user returns to the field. Marks clear as soon as the error does.
export function useFieldErrors(formId, error) {
  const [fields, setFields] = useState([]);
  const errorId = `${formId}-error`;
  return {
    errorId,
    setFrom: (err) => setFields(err?.fields || []),
    invalid: (name, describedBy) => {
      const bad = Boolean(error) && fields.includes(name);
      const ids = [describedBy, bad && errorId].filter(Boolean).join(' ');
      return { 'aria-invalid': bad || undefined, 'aria-describedby': ids || undefined };
    },
  };
}
