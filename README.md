# Mosaico Studio (`v1.0.0`)

Aplicativo mobile-first para **edição de fotos e criação de mosaicos** com suporte completo a **Web (PWA offline)** e **APK Android instalável** via Capacitor.

## Funcionalidades Principais

- **Estúdio de Mosaico**:
  - 12 modelos prontos de grade (de 2 a 9 fotos, clássicos e assimétricos).
  - Controle completo de **ordem e posição**: troca instantânea entre células por toque ou arraste, setas para mover ordem (`<` / `>`), embaralhamento rápido, zoom e pan por célula, giro de `90°` e espelhamento.
  - Personalização de **bordas, espaçamento, margem externa, arredondamento e 10 fundos** (sólidos, gradientes e pontilhado).
  - **Textos e adesivos vetoriais** arrastáveis, escaláveis e rotacionáveis diretamente sobre o mosaico.
  - Exportação final em **PNG ou JPG** com proporções prontas para redes sociais (`1:1`, `4:5`, `9:16`, `16:9`, `3:4`) e resolução até `2K`.
- **Editor de Foto Individual**:
  - Recorte por proporção, giro `90°`/ângulo fino, espelhamento horizontal e vertical.
  - 8 filtros prontos e controles manuais de brilho, contraste, saturação e temperatura com comparação **Antes / Depois**.
- **Galeria com Scroll Infinito**:
  - Listas de **Minhas Fotos** e **Meus Mosaicos** paginadas inicialmente em **5 itens** com carregamento progressivo sob demanda e animação suave.
- **100% Offline & Portabilidade**:
  - Persistência local-first em **IndexedDB** com sincronização e fallback automático em `localStorage`.
  - Backup e restauração em `.json` (mesclar ou substituir tudo + copiar/colar texto para WebViews) e relatório tabulado em `.csv`.

## Como Rodar Localmente

```bash
npm install --legacy-peer-deps
npm run dev
```

Acesse `http://localhost:3000`.

## Empacotamento Android (APK)

Consulte o guia passo a passo em [`BUILD_APK.md`](./BUILD_APK.md) para gerar o APK localmente com Android Studio ou automaticamente via **GitHub Actions**.
