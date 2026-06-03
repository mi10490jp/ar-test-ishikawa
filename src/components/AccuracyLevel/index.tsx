import type { JSX } from 'react';
import { I18n } from 'aws-amplify/utils';

export function AccuracyLevel({
  accuracyLevel,
}: {
  accuracyLevel: 'High' | 'Medium' | 'Low';
}): JSX.Element {
  return (
    <div
      style={{
        position: 'fixed',
        top: '1rem',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 10,
        padding: '0.5rem 1rem',
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        color: 'white',
        borderRadius: '8px',
        fontSize: '1rem',
        fontWeight: 'bold',
        textAlign: 'center',
      }}
    >
      {I18n.get('AccuracyLevel')}: {I18n.get(accuracyLevel)}
    </div>
  );
}
