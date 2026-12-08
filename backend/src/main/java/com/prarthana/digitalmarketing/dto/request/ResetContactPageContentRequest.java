package com.prarthana.digitalmarketing.dto.request;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;

public class ResetContactPageContentRequest {

    @NotNull
    @AssertTrue(message = "Reset confirmation must be true")
    private Boolean confirmReset;

    public Boolean getConfirmReset() { return confirmReset; }
    public void setConfirmReset(Boolean confirmReset) { this.confirmReset = confirmReset; }
}
