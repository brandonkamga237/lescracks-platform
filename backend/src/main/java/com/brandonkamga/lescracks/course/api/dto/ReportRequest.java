package com.brandonkamga.lescracks.course.api.dto;

import jakarta.validation.constraints.Size;

public record ReportRequest(@Size(max = 500, message = "Le motif tient en 500 caractères au plus.") String reason) {
}
