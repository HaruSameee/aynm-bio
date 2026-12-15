---
title: 日本語のフォルダ名でMCP for Unityの型検索が全滅した話——Assembly.GetName()が投げる例外
publishedAt: 2026-12-15T10:00:00+09:00
speaker: 春鮫
---

# はじめに

ClaudeにMCP for Unityを持たせて、手元のUnityのシーンを触らせていました【要確認: AIに作業させていたことを書くかどうか】。

オブジェクトを名前で探すのは通ります。ところがコンポーネントで探すと、全部落ちます。

```
String conversion error: Illegal byte sequence encounted in the input.
```

今回はこのエラーの原因を追って、手元で直して、上流にPRを出すところまでの記録です。

## 1. 症状

- `find_gameobjects` の `by_name` は通ります。検索語が日本語でも通ります
- `by_component` で `Camera` を指定すると、`UnityEngine.Camera` と書いても、上のエラーで落ちます
- `UnityEngine.Camera, UnityEngine.CoreModule` とアセンブリ名まで書くと通ります。**しかもその後は、ドメインリロードまで短い名前でも通ります**

最後の挙動がヒントでした。一度解決できた型はキャッシュから返るので、落ちているのは「型を探しに行く処理」の方です。

ちなみに最初はオブジェクト名の日本語を疑いました。外れでした（そりゃそう）。

## 2. 原因

MCP for Unityの `UnityTypeResolver` は、短い型名を解決するとき、読み込まれている全アセンブリに `Assembly.GetName()` を呼びます。

このプロジェクトでは、バイト列から読み込まれた一部のアセンブリで `GetName()` が例外を投げていました。具体的には、Harmonyの `HarmonySharedState` と、`execute_code` が作るメモリ上のCodeDomアセンブリです。

型名も `FullName` も `IsAssignableFrom` も普通に取れます。死んでいるのは `GetName()` と `CodeBase` だけでした。

そして走査の途中で例外が1つ出ると、走査全体が止まります。**読めないアセンブリが1個あるだけで、全部の型検索が巻き添えになっていた**わけです。

## 3. なぜ投げるのか

ここはまだ分かっていません。

このプロジェクトはパスに日本語が入っています。英字のパスのプロジェクトでは出ていません【要確認: 英字パスのプロジェクトで by_component を実際に試したか】。Monoがメモリ上のアセンブリの `CodeBase` を組み立てるときに、文字コードの変換で落ちているのでは、というのが今の推測です。

ただ、Linux の Mono 6.8 で日本語の作業ディレクトリを作っても再現しませんでした。Windows のUnity（2022.3.22f1）でしか見ていません。

## 4. 直し方

選択肢は3つありました。

1. フォルダ名を英字にする
2. 手元でパッチを当てる
3. 上流にPRを出す

1が一番早いです。ただ、それだと「1個読めないだけで全部止まる」という根っこが残ります。なので2と3にしました。

`GetName()` が投げたら `FullName` の先頭（最初のカンマまで）から名前を取る、という小さなヘルパーを足して、`GetName().Name` を読んでいる箇所を全部置き換えています。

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

`catch` が広いのはわざとです。Monoがここで何の例外型を投げるのか、ドキュメントに書かれていないので。

当てたあとは、`GetName()` が投げるアセンブリは読み込まれたままで、`Camera`・`Light`・`SkinnedMeshRenderer`・VRChat SDKのコンポーネントが**すべて `by_component` で引けるようになりました**。

## 5. Unityのパッケージを手元で直すときの罠

`Packages/com.coplaydev.unity-mcp` に直接ファイルを書くと、Unityはそのパスを `Library/PackageCache` の中身に付け替えます。つまりキャッシュを書き換えていることになって、次の解決で消えます。

なので、PackageCacheの中身を丸ごとプロジェクト内の別フォルダにコピーして直し、`Packages/manifest.json` の行をgitのURLから `file:` の相対パスに書き換えました。

代わりに本家の自動更新は止まります。上流で直ったらgitのURLに戻す予定です。

## 6. 上流へ

上流（CoplayDev/unity-mcp）の既定ブランチは `beta` で、`beta` から切って `beta` に出す決まりになっています。`beta` もまだ同じコードだったので、移植してPR #1540 を出しました【要確認: 公開時点のPRの状態（12/15時点ではまだOpen）】。

PRには「直したのは症状で、原因は分かっていない」とそのまま書いています。

テストは、`GetName()` が必ず投げる `Assembly` のサブクラスを作って3本足しました。この3本はMonoの `mcs` でコンパイルして通しましたが、`beta` 版をUnity上でコンパイルしてEditModeテストを全部回すところまではやっていません。

# おわりに

日本語のパスは、2026年になってもまだ罠でした。

同じエラーで詰まっている人がいたら、とりあえずフォルダ名を英字にすれば逃げられる（はず）です。
