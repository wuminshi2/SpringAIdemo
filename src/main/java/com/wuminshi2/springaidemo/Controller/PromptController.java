package com.wuminshi2.springaidemo.Controller;

import org.springframework.ai.chat.prompt.PromptTemplate;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/prompt")
public class PromptController {

    @Autowired
    private ChatModel chatModel;

    @GetMapping("/translate")
    public String translate(@RequestParam String text,
                            @RequestParam(defaultValue = "English") String lang) {
        String template = "请将以下文本翻译成 {lang}：\n\n{text}";
        PromptTemplate promptTemplate = new PromptTemplate(template);
        var prompt = promptTemplate.create(Map.of("lang", lang, "text", text));
        return chatModel.call(prompt).getResult().getOutput().getText();
    }
}