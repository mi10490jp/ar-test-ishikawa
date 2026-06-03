import { defineAuth } from '@aws-amplify/backend';

/**
 * Define and configure your auth resource
 * @see https://docs.amplify.aws/gen2/build-a-backend/auth
 */
export const auth = defineAuth({
  loginWith: {
    email: {
      verificationEmailStyle: 'CODE',
      verificationEmailSubject: '[AR アプリ Web] 確認コードのお知らせ',
      verificationEmailBody: (createCode) =>
        `メールアドレスを確認します。登録画面に以下の確認コードを入力してください。<br>
      確認コード: ${createCode()}
      `,
      userInvitation: {
        emailSubject: '[AR アプリ Web] 初期パスワードのお知らせ',
        emailBody: (user, code) =>
          `[AR アプリ Web] にあなたのアカウントを作成しました。ログイン画面に以下のメールアドレス、パスワードを入力してください。<br>
        メールアドレス: ${user()}<br>
        初期パスワード: ${code()}<br>
        ※ ログイン後、パスワードを変更する必要があります。
        `,
      },
    },
  },
});
