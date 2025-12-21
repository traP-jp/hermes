FROM node:25-alpine

# pnpmをインストール（このレイヤーはキャッシュされる）
RUN npm install -g pnpm@10.15.1

WORKDIR /app

# 依存関係ファイルだけ先にコピー（キャッシュ効率化のキモ）
# package.jsonやpnpm-lock.yamlが変わらない限り、このレイヤーはキャッシュされる
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# ソースをコピーしてビルド（ソース変更時のみ再実行）
COPY . .
RUN pnpm build

# public と static ファイルをstandaloneにコピー
RUN cp -r src/public .next/standalone/ && \
    mkdir -p .next/standalone/.next && \
    cp -r .next/static .next/standalone/.next/

ENV HOSTNAME=0.0.0.0
CMD ["node", ".next/standalone/server.js"]
