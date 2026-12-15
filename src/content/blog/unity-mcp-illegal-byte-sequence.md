---
title: 日本語のフォルダ名でMCP for Unityの型検索が全滅した——Assembly.GetName()が投げる例外
publishedAt: 2026-12-15T10:00:00+09:00
speaker: 春鮫
---

ClaudeにMCP for Unityを持たせて、手元のUnityのシーンを触らせていた。

オブジェクトを名前で探すのは通る。コンポーネントで探すと、全部落ちる。

```
String conversion error: Illegal byte sequence encounted in the input.
```

## 症状

- `find_gameobjects` の `by_name` は通る。検索語が日本語でも通る
- `by_component` で `Camera` も `UnityEngine.Camera` も、上のエラーで落ちる
- `UnityEngine.Camera, UnityEngine.CoreModule` とアセンブリ名まで書くと通る。しかもその後は、ドメインリロードまで短い名前でも通る

最後の挙動がヒントだった。一度解決できた型はキャッシュから返るので、落ちているのは「型を探しに行く処理」の方だ。

最初はオブジェクト名の日本語を疑った。外れだった。

## 原因

MCP for Unityの `UnityTypeResolver` は、短い型名を解決するとき、読み込まれている全アセンブリに `Assembly.GetName()` を呼ぶ。

このプロジェクトでは、バイト列から読み込まれた一部のアセンブリ——Harmonyの `HarmonySharedState` と、`execute_code` が作るメモリ上のCodeDomアセンブリ——で `GetName()` が例外を投げていた。

型名も `FullName` も `IsAssignableFrom` も普通に取れる。死んでいるのは `GetName()` と `CodeBase` だけだ。

そして走査の途中で例外が1つ出ると、走査全体が止まる。読めないアセンブリが1個あるだけで、全部の型検索が巻き添えになっていた。

## なぜ投げるのか

ここはまだ分かっていない。

このプロジェクトはパスに日本語が入っている。英字のパスのプロジェクトでは出ていない【要確認: 英字パスのプロジェクトで by_component を実際に試したか】。Monoがメモリ上のアセンブリの `CodeBase` を組み立てるとき、文字コードの変換で落ちているのでは、というのが今の推測だ。

ただ、Linux の Mono 6.8 で日本語の作業ディレクトリを作っても再現しなかった。Windows のUnity（2022.3.22f1）でしか見ていない。

## 直し方

選択肢は3つあった。

1. フォルダ名を英字にする
2. 手元でパッチを当てる
3. 上流にPRを出す

1が一番早い。ただ「1個読めないだけで全部止まる」という根っこは残る。2と3にした。

`GetName()` が投げたら `FullName` の先頭（最初のカンマまで）から名前を取る、という小さなヘルパーを足して、`GetName().Name` を読んでいる箇所を全部置き換えた。

```csharp
public static string GetSimpleName(Assembly assembly)
{
    if (assembly == null) return null;
    try
    {
        return assembly.GetName().Name;
    }
    catch
    {
        string fullName;
        try { fullName = assembly.FullName; }
        catch { return null; }
        if (string.IsNullOrEmpty(fullName)) return null;
        int comma = fullName.IndexOf(',');
        return (comma >= 0 ? fullName.Substring(0, comma) : fullName).Trim();
    }
}
```

`catch` が広いのはわざとだ。Monoがここで何の例外型を投げるのか、ドキュメントに書かれていない。

当てたあとは、`GetName()` が投げるアセンブリは読み込まれたまま、`Camera`・`Light`・`SkinnedMeshRenderer`・VRChat SDKのコンポーネントがすべて `by_component` で引けるようになった。

## Unityのパッケージを手元で直すときの罠

`Packages/com.coplaydev.unity-mcp` に直接ファイルを書くと、Unityはそのパスを `Library/PackageCache` の中身に付け替える。つまりキャッシュを書き換えることになり、次の解決で消える。

なので、PackageCacheの中身を丸ごとプロジェクト内の別フォルダにコピーして直し、`Packages/manifest.json` の行をgitのURLから `file:` の相対パスに書き換えた。

代わりに本家の自動更新は止まる。上流で直ったらgitのURLに戻す。

## 上流へ

上流（CoplayDev/unity-mcp）の既定ブランチは `beta` で、`beta` から切って `beta` に出す決まりになっている。`beta` もまだ同じコードだったので、移植してPR #1540 を出した【要確認: 公開時点のPRの状態（12/15時点はレビュー待ち）】。

PRには「直したのは症状で、原因は分かっていない」とそのまま書いた。

テストは `GetName()` が必ず投げる `Assembly` のサブクラスを作って3本足した。この3本はMonoの `mcs` でコンパイルして通したが、`beta` 版をUnity上でコンパイルしてEditModeテストを全部回すところまではやっていない。

日本語のパスは、2026年になってもまだ罠だった。
