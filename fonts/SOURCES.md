# Bundled Hanja fonts

## Font selection update

The original device-default font is now a separate `default` option. The brush option (`kai`, retained for saved-setting compatibility) now uses **Yuji Syuku** rather than LXGW WenKai TC. Iansui and LXGW WenKai are both derived from Klee One, which made their appearance too similar. Yuji Syuku uses a different brush-calligraphy design. Upstream source: https://github.com/Kinutafontfactory/Yuji . Binary: Fontsource `fonts/google/yuji-syuku/files/yuji-syuku-japanese-400-normal.woff`, unmodified, SIL OFL 1.1 (LICENSE-yuji-syuku.txt).

Yuji supports 232/239 built-in Hanja. The remaining 娛强敎狀緖脫說 use the existing bundled HanjaKai as an explicit fallback; no glyphs are replaced by Japanese variants. Shapes of supported characters follow the upstream font design, which may differ by region. The two options are now labelled Brush / Handwriting instead of implying that Klee derivatives have very different designs.

Except for the two explicitly documented Korean-variant supplements below, font files are redistributed unmodified from Fontsource's Google Fonts packages under SIL OFL 1.1. License files are included alongside the fonts. No external font service is used at runtime.

| UI key | Family | Source blob SHA |
|---|---|---|
| sans | Noto Sans TC | 91089fa5e4c86bc741e8e1f5f973a7451136bb10 |
| serif | Noto Serif TC | db7f936299cc67f42f6c5284667d37887b25e5b1 |
| kai | LXGW WenKai TC | b9b30469861b80037422586556f95da4a9f72e29 |
| song | Iansui | 91c1d1081643bfba1f701553ee7498d33d17ff37 |

Sources: https://github.com/fontsource/font-files/tree/main/fonts/google

The full Chinese-traditional subset is bundled for each family, plus five upstream numbered subsets to cover the Korean Hanja variants 强敎眞緖迹. CSS limits these extra subsets to those glyphs. Other imported characters outside the bundled coverage can fall back to system fonts. The regular weight is provided; bolder weights may be synthesized by the browser, and lighter weights may be mapped to regular.

## Extra subset blob SHAs

Noto Sans TC and Noto Serif TC omit 敎 and 緖 even in their extended ranges. `sans-kr.woff` and `serif-kr.woff` are two-glyph supplements subset from the Korean faces of the installed Noto CJK regular collections. Their internal family names were renamed to HanjaSupplementSans/Serif; their outlines are unchanged. The full source copyright/license is in LICENSE-noto-cjk-supplements.txt and the reproducible conversion is tools/build-font-supplements.py. Other files are unchanged upstream WOFFs.

- sans-49.woff: 7e37809afd2df977c6118fd2e75b1d3ce40374ce (noto-sans-tc-49-400-normal.woff)
- sans-54.woff: d887b8da26686e71aea48ad46f20f6958713fb5a (noto-sans-tc-54-400-normal.woff)
- sans-70.woff: 086d33e33f4cfc2aeb782e00c37946663db6f04d (noto-sans-tc-70-400-normal.woff)
- sans-105.woff: 85211fa39d84a755165a542486dc51614c7224e8 (noto-sans-tc-105-400-normal.woff)
- sans-107.woff: 0faf54dea57dbd4a84b986d0c34817c146f1b6c5 (noto-sans-tc-107-400-normal.woff)
- serif-49.woff: d0b9872f8f2f536842da1d73fe25f0e6234b6423 (noto-serif-tc-49-400-normal.woff)
- serif-54.woff: 35d76d195b7eea19c1e9b52894de28b5dd6663ae (noto-serif-tc-54-400-normal.woff)
- serif-70.woff: 222393502212b76e011e706777e59f5a757c3eca (noto-serif-tc-70-400-normal.woff)
- serif-105.woff: 72ce05a3da2131b0dea83cc6b0dd34022d58fbd5 (noto-serif-tc-105-400-normal.woff)
- serif-107.woff: b859d0331ee70d9224923e0b27a939bfb323167a (noto-serif-tc-107-400-normal.woff)
- kai-49.woff: 57347a0a306afc0d18a8733490a9d597dcbe50dc (lxgw-wenkai-tc-49-400-normal.woff)
- kai-54.woff: d1458867e550fed1b4c3cdb93fc19df140ab5802 (lxgw-wenkai-tc-54-400-normal.woff)
- kai-70.woff: b187c328b5f7a17161b013cca4dcd0acacaf9817 (lxgw-wenkai-tc-70-400-normal.woff)
- kai-105.woff: 3c0978eb5979401c4cfa15ac07728bb37fd568a2 (lxgw-wenkai-tc-105-400-normal.woff)
- kai-107.woff: 6057629cef78bb97821380c209795462e0e07c86 (lxgw-wenkai-tc-107-400-normal.woff)
- song-49.woff: 6cb7ca9db76b53f515de2e46f986df8b19febf8f (iansui-49-400-normal.woff)
- song-54.woff: 62bc9c230e4392315ad0dd86036b50515d10929b (iansui-54-400-normal.woff)
- song-70.woff: 0931792d3b756f8b601d0157cc78f3fde8df1b59 (iansui-70-400-normal.woff)
- song-105.woff: d42728bed558f350a457c90f52491380c46b80bd (iansui-105-400-normal.woff)
- song-107.woff: bc334c3bf142ec2a020ac2189967ccd06686b97e (iansui-107-400-normal.woff)
