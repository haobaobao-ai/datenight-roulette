# DateNight Roulette 部署指南

恭喜你！这个网页应用已经开发完成了。接下来，为了让你和女朋友可以同时在线使用，你需要把它部署到公网上。

我们将使用 **Vercel** 来免费部署你的网页，它非常简单且稳定。

## 第一步：上传代码到 GitHub

1.  **注册/登录 GitHub**：
    *   访问 [https://github.com/](https://github.com/) 注册一个账号。

2.  **创建新仓库 (Repository)**：
    *   点击右上角的 `+` 号 -> `New repository`。
    *   **Repository name**: 填入 `datenight-roulette`（或其他你喜欢的名字）。
    *   **Public/Private**: 建议选 `Public`（公开，免费且方便）或 `Private`（私有）。
    *   点击 `Create repository`。

3.  **上传代码**：
    *   如果你熟悉 Git 命令，可以在本地终端运行：
        ```bash
        git init
        git add .
        git commit -m "Initial commit"
        git branch -M main
        git remote add origin https://github.com/你的用户名/datenight-roulette.git
        git push -u origin main
        ```
    *   **如果不熟悉 Git 命令（推荐）**：
        *   在 GitHub 仓库页面，点击 `uploading an existing file`。
        *   直接把本地 `datenight-roulette` 文件夹里的**所有文件**拖进去。
        *   点击底部的 `Commit changes` 按钮。

## 第二步：在 Vercel 上部署

1.  **注册/登录 Vercel**：
    *   访问 [https://vercel.com/](https://vercel.com/)。
    *   选择 `Continue with GitHub` 登录。

2.  **导入项目**：
    *   登录后，在 Dashboard 点击 `Add New...` -> `Project`。
    *   在左侧列表里找到你刚才创建的 GitHub 仓库 `datenight-roulette`，点击 `Import`。

3.  **配置与部署**：
    *   **Framework Preset**: Vercel 通常会自动识别为 `Vite`。
    *   **Root Directory**: 保持默认 `./`。
    *   **Build Command**: 保持默认 `npm run build`。
    *   **Output Directory**: 保持默认 `dist`。
    *   **Environment Variables (环境变量)**：
        *   这一步很重要！为了让 DeepSeek/Gemini 能用，你需要添加变量。
        *   Name: `VITE_GEMINI_API_KEY`
        *   Value: 你的 Gemini API Key（如果有）。
        *   *注意：DeepSeek 的 Key 是你在网页前端手动输入的，所以这里不强制配，但配了更安全。*
    *   点击 **Deploy** 按钮。

4.  **等待部署完成**：
    *   Vercel 会自动下载代码、安装依赖、打包构建。
    *   等待约 1-2 分钟，屏幕上会撒花庆祝 🎉，并显示一个 **Domain (域名)**，例如 `datenight-roulette-two.vercel.app`。

## 第三步：分享给女朋友

1.  **复制链接**：
    *   把 Vercel 生成的那个链接复制下来。
2.  **发送给她**：
    *   微信发给她，让她在手机或电脑浏览器打开。
    *   你自己也打开这个链接。
3.  **开始使用**：
    *   你们会看到同样的画面。
    *   点击右上角 `Setup`，确保两人的 `Room Code` (房间号) 是一样的（默认是 `SWEETHEARTS-123`，也可以在 URL 后加 `?room=our-love` 来改）。
    *   **设置 AI**：记得在你的手机/电脑上点 `Setup` -> `DeepSeek` -> 填入 Key -> `Save`。
        *   *小提示：Key 是保存在各自浏览器的，所以她那边如果也要用 AI 聊天，也需要填一下 Key（或者你帮她填好）。*

## 常见问题

*   **Q: 为什么她那边转盘不动？**
    *   A: 确保你们连的是同一个服务器。如果你用 Vercel 部署，WebSocket 服务（实时同步）可能需要配置额外的服务器（如 Render.com）才能完美支持 Socket.io。
    *   **简易版方案**：目前的 Socket.io 代码在 Vercel 的 Serverless 环境下可能**无法维持长连接**。
    *   **推荐进阶方案**：如果 Vercel 部署后发现同步有问题，建议使用 **Render.com** 部署后端，或者使用第三方即时通讯服务（如 Firebase/Supabase），但这稍微复杂一点。
    *   *先试用 Vercel 看看，如果同步不稳定，可以联系我帮你改成轮询模式或适配 Serverless。*

祝你们用餐愉快！❤️
