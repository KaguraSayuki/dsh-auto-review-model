# Auto Review 模型

为 DeepSeek Harness 的官方 Auto Review 单独选择审查模型。打开对话页的 **模型菜单 → Auto Review 模型**，可直接选择供应商、模型和推理强度。也可以在 **插件 → Auto Review 模型** 调整同一份设置。

- **跟随会话**使用对话当前的模型。这是首次安装的默认模式。
- **使用独立模型**将后续 Auto Review 请求发给指定模型，应用于当前 profile 的所有对话。如果该路由失效，DSH 会报告审查失败，避免费用回落到主模型。
- 界面复用 DSH 原生菜单和设置组件，已在 DSH 默认外观和 Claude Style 0.22.1 下验证。

## 安装

插件 0.3.3 适配 DSH 0.3.0-rc.4，通过 DSH 0.2.3-alpha.3 起提供的 `remote.models.catalog()` 读取模型目录。升级后原有配置继续生效。使用前请启用 DSH 内置的 **Experimental Auto Review** 插件，并在对话的权限菜单选择 **Auto**。

### DSH 桌面版（Windows、macOS）

打开 **插件 → 添加插件**。如果出现添加方式菜单，选择 **安装第三方插件**。将下方的 GitHub 地址粘贴到 **包名或地址**，点击 **安装** 即可从主分支安装。

```text
github:KaguraSayuki/dsh-auto-review-model#main
```

桌面 profile 由 Electron 应用管理，独立 CLI 中的 `dsh plugin --profile desktop` 会被拒绝。也可[下载主分支源码](https://github.com/KaguraSayuki/dsh-auto-review-model/archive/refs/heads/main.zip)并解压，在同一个安装输入框中填写包含 `package.json` 的本地目录。

### 独立 Web profile

```sh
dsh plugin --profile web add 'github:KaguraSayuki/dsh-auto-review-model#main'
```

### 旧版 DSH

仍在使用 DSH 0.2.2-rc.5 的用户可安装 [插件 0.3.2](https://github.com/KaguraSayuki/dsh-auto-review-model/releases/tag/v0.3.2)。桌面版可将以下发布包地址粘贴到 **包名或地址**。

```text
https://github.com/KaguraSayuki/dsh-auto-review-model/releases/download/v0.3.2/dsh-auto-review-model-0.3.2.tgz
```

## 审查用量

每次审查的路由、时间、流终止状态及模型适配器返回的 token 用量都会记录到当前 profile 的 `auto-review-usage.jsonl`。桌面版默认路径为 `~/.dsh/profiles/desktop/auto-review-usage.jsonl`。适配器未提供有效用量时记为 `null`。费用以供应商账单为准。

## 测试

```sh
node --test tests/route.test.mjs
```
