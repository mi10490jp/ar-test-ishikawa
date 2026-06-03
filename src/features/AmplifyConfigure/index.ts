'use client';
import { Amplify } from 'aws-amplify';
import { I18n } from 'aws-amplify/utils';
import { vocabularies } from '@/i18n/VocabulariesWebapp';
import outputs from '@/../amplify_outputs.json';

Amplify.configure(outputs);

I18n.putVocabularies(vocabularies);
I18n.setLanguage('ja');

export function AmplifyConfigure(): null {
  return null;
}
