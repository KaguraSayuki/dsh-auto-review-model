# DSH Auto Review 模型

为 DeepSeek Harness 的自动审查单独指定模型。你可以继续用主模型写代码，让成本更低的模型审查工具调用。

## 安装

在 **DSH 0.3.0-rc.4** 桌面版（Windows、macOS）中，直接粘贴安装包地址即可，无需手动下载。

1. 打开 **插件 → 添加插件 → 安装第三方插件**。
2. 将下方地址粘贴到 **包名或地址**，点击 **安装**。

```text
https://github.com/KaguraSayuki/dsh-auto-review-model/releases/download/v0.3.3/dsh-auto-review-model-0.3.3.tgz
```

<details>
<summary>独立 Web 版安装命令</summary>

```sh
dsh plugin --profile web add 'https://github.com/KaguraSayuki/dsh-auto-review-model/releases/download/v0.3.3/dsh-auto-review-model-0.3.3.tgz'
```

</details>

## 选择审查模型

1. 在 **插件** 中启用 DSH 内置的 **自动授权审查** 和本插件 **Auto Review 模型**。
2. 在对话页打开 **模型菜单 → Auto Review 模型**，选择 **使用独立模型**。
3. 选择审查供应商和模型，按需设置推理强度，点击 **保存**。
4. 在需要自动审查的对话中，打开权限菜单，选择 **自动审查**（Auto）。

**审查模型按配置（profile）共享，自动审查按对话开启。** 保存后，当前配置下的所有对话从下一次审查起使用新模型。要恢复默认行为，选择 **跟随会话** 并保存。

你也可以在 **插件 → Auto Review 模型** 修改同一份设置。两个入口都使用 DSH 原生控件，支持默认外观和 Claude Style。

> 你选择的审查供应商会收到待执行的操作和相关对话内容。独立模型不可用时，DSH 会报告审查失败，不会自动改用对话模型。

## 查看审查用量

插件将每次审查的用量单独写入当前配置目录的 `auto-review-usage.jsonl`。桌面版默认路径为 `~/.dsh/profiles/desktop/auto-review-usage.jsonl`。

每行记录审查时间、会话 ID、供应商、模型、请求结束状态和 token 用量，不保存对话正文或工具参数。`usage` 为 `null` 表示模型适配器未返回有效用量。实际费用以供应商账单为准。

## 兼容性与升级

| DSH 版本 | 插件版本 |
| --- | --- |
| 0.3.0-rc.4 | [v0.3.3](https://github.com/KaguraSayuki/dsh-auto-review-model/releases/tag/v0.3.3) |
| 0.2.2-rc.5 | [v0.3.2](https://github.com/KaguraSayuki/dsh-auto-review-model/releases/tag/v0.3.2) |

DSH 从 0.2.3-alpha.3 起更换了模型目录接口。如果升级 DSH 后无法加载模型列表，请安装 v0.3.3。原有模型设置仍可沿用。
