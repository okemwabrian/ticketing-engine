package com.okemwa.ticketing_engine.common.exception;

public record ApiErrorResponse(int status, String error, String message, String path) {}
