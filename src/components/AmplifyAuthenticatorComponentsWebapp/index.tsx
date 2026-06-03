import type { JSX } from 'react';
import { View, Heading, useTheme } from '@aws-amplify/ui-react';
import { I18n } from 'aws-amplify/utils';

export const components = {
  Header(): JSX.Element {
    const { tokens } = useTheme();

    return (
      <View textAlign="center" padding={tokens.space.large}>
        <Heading level={1}>{I18n.get('Title')}</Heading>
      </View>
    );
  },
};
