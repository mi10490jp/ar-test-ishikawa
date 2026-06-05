# AR アプリ Web

## フレームワーク

- pnpm 9.7.0
- nodejs 20.17.0
- Amplify Gen2

## 環境変数の設定

環境変数 `NEXT_PUBLIC_GRAPHQL_URL` に使用する AR 管理ツールの GraphQL URL を指定してください。

```.env
NEXT_PUBLIC_GRAPHQL_URL=https://xxxxxxxxxxxxxxxxxxxxxxxxxx.appsync-api.ap-northeast-1.amazonaws.com/graphql
```

AR ランタイム切り替え用の環境変数です。

```.env
# xr8 | zappar
NEXT_PUBLIC_AR_RUNTIME=xr8
```

Zappar SDK は `npm install` で導入します（Script 読み込みは不要）。

`NEXT_PUBLIC_AR_RUNTIME` は URL クエリ `arRuntime` で上書きできます。

- `?arRuntime=xr8`
- `?arRuntime=zappar`

現在の実装では、`zappar` の Indoor モードでも Immersal ローカライズを実行します（レンダラーのフレームキャプチャを利用）。

## OpenID Connect の設定

使用する AR 管理ツールの AppSync の OpenID Connect 設定において、Issuer URL に AR Web アプリの Cognito URL を指定してください。

```
https://cognito-idp.{region}.amazonaws.com/{userPoolId}
```

## Sand Box 構築

```bash
pnpm ampx sandbox
```

AWS profile を指定してのSand Box 実行

```bash
pnpm ampx sandbox --profile my-other-profile
```

## ローカル環境での開始

```bash
pnpm install
pnpm dev
```
