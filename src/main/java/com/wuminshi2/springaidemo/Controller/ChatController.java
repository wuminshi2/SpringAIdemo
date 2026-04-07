package com.wuminshi2.springaidemo.Controller;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api/chat")
public class ChatController {
    private final ChatClient chatClient;
    public ChatController(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    //简单对话
    @GetMapping
    public String chat(@RequestParam(defaultValue = "Hello") String message){
        return chatClient.prompt()
                .user( message)
                .call()
                .content();
    }

    //流式输出
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<String> chatStream(@RequestParam(defaultValue = "Hello") String message) {
        return chatClient.prompt()
                .user(message)
                .stream()
                .content();
    }
}
