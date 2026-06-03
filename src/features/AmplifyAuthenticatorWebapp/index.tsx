'use client';
import type { JSX, ReactNode } from 'react';
import { View, Authenticator, translations } from '@aws-amplify/ui-react';
import { I18n } from 'aws-amplify/utils';
import { components } from '@/components/AmplifyAuthenticatorComponentsWebapp';
import { jaDict } from '@/i18n/AuthenticatorDictionaryWebapp';

I18n.putVocabularies(translations);
I18n.putVocabularies(jaDict);
I18n.setLanguage('ja');

export function AmplifyAuthenticator({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  return (
    <Authenticator hideSignUp={true} components={components}>
      <View>{children}</View>
    </Authenticator>
  );
}
