# Spring AI Demo

基于 Spring Boot 4 + Spring AI 的大模型对话应用，接入 DeepSeek，包含流式聊天、记忆对话、翻译三大功能，自带前端页面。

## 技术栈

- Java 17 / Spring Boot 4.0.5 / Spring AI 2.0.0-M4
- 模型：DeepSeek（OpenAI SDK 兼容）
- 前端：原生 HTML/CSS/JS（Glassmorphism 风格）

## 项目结构

```
src/main/java/com/wuminshi2/springaidemo/
├── Controller/
│   ├── ChatController.java          # 普通对话 + SSE 流式对话
│   ├── MemoryChatController.java    # 带上下文记忆的对话
│   └── PromptController.java        # Prompt 模板翻译
├── config/
│   └── AiConfig.java                # ChatMemory 配置
└── SpringAIdemoApplication.java

src/main/resources/
├── static/                          # 前端页面
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── application.yml                  # 主配置
└── application-dev.yml              # 开发环境配置（含 API Key，已 gitignore）
```

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/chat?message=` | GET | 普通对话，同步返回 |
| `/api/chat/stream?message=` | GET | 流式对话，SSE 返回 |
| `/api/memory-chat?message=&sessionId=` | GET | 记忆对话，同 sessionId 共享上下文 |
| `/api/prompt/translate?text=&lang=` | GET | 翻译，默认目标语言 English |

## 快速启动

1. 复制配置文件并填入你的 API Key：

```bash
cp src/main/resources/application.yml.example src/main/resources/application-dev.yml
```

2. 编辑 `application-dev.yml`，替换 `YOUR_DEEPSEEK_API_KEY`。

3. 启动：

```bash
./mvnw spring-boot:run
```

4. 访问 http://localhost:8080
