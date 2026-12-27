# Vertente: app Android

O app é o próprio jogo empacotado com o [Capacitor](https://capacitorjs.com). Leva tudo dentro e funciona sem internet.

| Item | Valor |
|---|---|
| Nome do pacote | `com.bentevi.vertente` (o APK de teste usa `com.bentevi.vertente.teste`) |
| Versão exibida | a de `package.json` |
| Código da versão | número da execução do GitHub Actions, aumenta sozinho |
| Android mínimo e alvo | 7.0 (API 24) e API 36 |

O nome do pacote não pode mudar depois do primeiro envio à Play. Para trocar, faça antes, em `capacitor.config.json`, `android/app/build.gradle` e na pasta de `MainActivity.java`.

## Instalar no celular

1. No celular, abra [vertente.apk](https://github.com/jecal17-cmd/vertente/raw/apk/vertente.apk). Baixa direto, sem login.
2. Abra o arquivo e aceite "instalar apps desconhecidos" quando o Android pedir.

Uma versão nova instala por cima da antiga e mantém o progresso. O APK de teste é outro app para o Android: convive com a versão da Play, mas não passa o progresso para ela.

## Gerar um APK novo

Todo envio de código para o GitHub já gera. O fluxo **App Android** confere os níveis e compila. Depois, em emuladores com Android 11 e 15, instala o APK novo por cima do que está em uso, confere se o progresso continuou, faz o tutorial e joga uma partida. Se tudo passar, troca o arquivo do ramo `apk`. Também dá para rodar à mão: aba **Actions → App Android → Run workflow**.

Se o teste falhar, o APK anterior continua no lugar e as telas da falha vão para o ramo `apk-falhou`.

## Publicar na Google Play

O fluxo gera também o AAB assinado quando o repositório tem os quatro *secrets*, os mesmos nomes usados no Ler Brincando: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` e `ANDROID_KEY_PASSWORD` (Settings → Secrets and variables → Actions). O arquivo sai no pacote da execução, como `vertente-play-N.aab`.

A chave de upload é uma só para Vertente, Cobertura e Correnteza. Ela fica no computador do Jean (`Documentos/Bentevi-chaves/bentevi-jogos-upload.jks`), com cópia de segurança, e nunca vai para o repositório.

Textos, imagens e respostas da Play Console: [loja-play/LEIAME.md](loja-play/LEIAME.md).

A chave `android/app/teste.keystore` é pública de propósito e só assina o APK de teste. Não a use na Play.

## Compilar no próprio computador (opcional)

Precisa de Node 22, JDK 21 e Android Studio.

```bash
npm install
npm run app:sync     # monta o jogo e copia para android/
npm run app:abrir    # abre no Android Studio
```

Com um celular ligado por USB e o APK em mãos: `node tools/testar_apk.mjs vertente.apk`.

## O que é próprio do Android

- `src/android.js`: botão Voltar e gravação do progresso no armazenamento nativo
- `tools/icones_android.py`: ícone do app a partir de `arte/icone.png`
- `android/app/src/main/res/values/`: cor de abertura e tema
