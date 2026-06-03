import { gql } from '@apollo/client';

export const WRITE_TIME_STREAM = gql`
  mutation MyMutation($records: String!) {
    writeTimestream(records: $records)
  }
`;
