import './globals.css';
import type { JSX } from 'react';
import { I18n } from 'aws-amplify/utils';
import type { Metadata } from 'next';
import { Noto_Sans_JP } from 'next/font/google';
import '@aws-amplify/ui-react/styles.css';
import { AmplifyAuthenticator } from '@/features/AmplifyAuthenticatorWebapp';
import { AmplifyConfigure } from '@/features/AmplifyConfigure';
import { GraphQlClient } from '@/features/GraphQlClient';
import { vocabularies } from '@/i18n/VocabulariesWebapp';
import { ErrorDialogProvider } from '@/contexts/errorDialogContext';
import { UserProvider } from '@/contexts/userContext';
const notoSansJp = Noto_Sans_JP({ subsets: ['latin'] });

I18n.putVocabularies(vocabularies);
I18n.setLanguage('ja');

export const metadata: Metadata = {
  title: String(I18n.get('Title')),
  description: String(I18n.get('Description')),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): JSX.Element {
  return (
    <html lang="ja">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className={notoSansJp.className}>
        <AmplifyConfigure />
        <AmplifyAuthenticator>
          <UserProvider>
            <ErrorDialogProvider>
              <GraphQlClient>
                <main>{children}</main>
              </GraphQlClient>
            </ErrorDialogProvider>
          </UserProvider>
        </AmplifyAuthenticator>
      </body>
    </html>
  );
}
