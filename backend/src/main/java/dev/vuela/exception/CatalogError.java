package dev.vuela.exception;

import org.springframework.http.HttpStatus;

public class CatalogError extends RuntimeException {
    public final HttpStatus status;

    public CatalogError(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }
}
