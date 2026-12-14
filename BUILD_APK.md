# Guia de Build do APK Android — Mosaico Studio

Este projeto já vem configurado com **Capacitor**, área segura nativa (edge-to-edge compatível com Android 15/16+), ícones personalizados e workflow pronto de CI/CD no GitHub Actions.

---

## Opção 1: Gerar e Baixar o APK pelo GitHub Actions (Sem Android Studio)

1. Envie este repositório para o GitHub na branch `main` ou `master`.
2. O workflow **Build Android APK** (`.github/workflows/build-apk.yml`) será executado automaticamente a cada `push`, ou você pode dispará-lo manualmente:
   - Abra a aba **Actions** no repositório do GitHub.
   - Selecione **Build Android APK** no menu lateral.
   - Clique em **Run workflow** e confirme.
3. Ao finalizar o build (~3 a 5 minutos), role até a seção **Artifacts** na execução concluída.
4. Clique em **`mosaico-studio-debug-apk`** para baixar o arquivo `.zip` contendo `app-debug.apk`.
5. Transfira o `app-debug.apk` para seu celular Android e instale (habilitando *Fontes desconhecidas / Instalar apps desconhecidos* se solicitado).

---

## Opção 2: Build Local com Android Studio / Gradle

### Pré-requisitos
- **Node.js 22+**
- **Java 21 (JDK Temurin)**
- **Android Studio** (com Android SDK instalado)

### Passos

1. Instale as dependências e sincronize o projeto web com a pasta `android/`:
   ```bash
   npm install --legacy-peer-deps
   npm run android:sync
   ```
2. Para abrir no Android Studio:
   ```bash
   npm run android:open
   ```
3. Ou gere o APK diretamente pelo terminal:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
4. O APK será gerado em:
   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```

## Detalhes Técnicos Já Configurados

- **Área Segura Edge-to-Edge (`MainActivity.java`)**: Aplica os insets nativos (`systemBars | displayCutout | ime`) no container raiz `android.R.id.content` com fundo `#EFE7A3` e ícones escuros nas barras do sistema, evitando colisão com barra de notificações, câmera ou barra de gestos sem duplicar espaçamentos CSS.
- **Espelho Google Maven Central**: Configurado antes de `mavenCentral()` em `android/build.gradle` e via `init.d` no GitHub Actions para evitar erros `HTTP 429`.
- **Ícones Próprios**: Os ícones `mipmap-*` e `ic_launcher_background.xml` usam a identidade do **Mosaico Studio** (e não o ícone padrão do Capacitor).
