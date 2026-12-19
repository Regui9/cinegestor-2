package dev.vuela.exception;

import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

@RestControllerAdvice
public class ApiErrors extends ResponseEntityExceptionHandler {
    @ExceptionHandler(CatalogError.class)
    ProblemDetail catalog(CatalogError error) {
        return ProblemDetail.forStatusAndDetail(error.status, error.getMessage());
    }
}
