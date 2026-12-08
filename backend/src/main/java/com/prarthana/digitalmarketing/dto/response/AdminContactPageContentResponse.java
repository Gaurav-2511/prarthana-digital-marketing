package com.prarthana.digitalmarketing.dto.response;

import java.time.LocalDateTime;

public record AdminContactPageContentResponse(
        ContactPageContentResponse content,
        Boolean published,
        LocalDateTime updatedAt
) {}
