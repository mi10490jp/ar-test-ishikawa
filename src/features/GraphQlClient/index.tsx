'use client';
import type { JSX, ReactNode } from 'react';
import { useMemo } from 'react';
import {
  ApolloClient,
  InMemoryCache,
  ApolloProvider,
  createHttpLink,
} from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { fetchAuthSession } from 'aws-amplify/auth';
import { GRAPHQL_URL } from '@/consts/graphql';

export function GraphQlClient({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const client = useMemo(() => {
    const httpLink = createHttpLink({
      uri: GRAPHQL_URL,
    });

    const authLink = setContext(async (_, { headers }) => {
      const session = await fetchAuthSession();
      const token = session.tokens?.accessToken.toString();

      return {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- TODO: add type
        headers: {
          ...headers,
          authorization: token != null ? `Bearer ${token}` : '',
        },
      };
    });

    return new ApolloClient({
      link: authLink.concat(httpLink),
      cache: new InMemoryCache(),
    });
  }, []);

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
