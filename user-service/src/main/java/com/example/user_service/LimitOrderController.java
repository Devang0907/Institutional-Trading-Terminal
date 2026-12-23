package com.example.user_service;

import jakarta.servlet.http.HttpSession;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/limit-orders")
public class LimitOrderController {
    private final LimitOrderRepository orders;
    private final PaperExecution execution;

    public LimitOrderController(LimitOrderRepository orders, PaperExecution execution) {
        this.orders = orders;
        this.execution = execution;
    }

    private String owner(HttpSession session) {
        if (session.getAttribute("username") instanceof String username) return username;
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in again to manage limit orders.");
    }

    @ExceptionHandler(ResponseStatusException.class)
    public org.springframework.http.ResponseEntity<?> error(ResponseStatusException ex) {
        return org.springframework.http.ResponseEntity.status(ex.getStatusCode()).body(java.util.Map.of("message", ex.getReason()));
    }

    @GetMapping
    public List<LimitOrder> pending(HttpSession session) {
        return orders.findByUsernameAndStatusOrderByCreatedAt(owner(session), "PENDING");
    }

    @PostMapping
    public LimitOrder submit(HttpSession session, @RequestBody PaperExecution.Request request) {
        return execution.submit(owner(session), request);
    }

    @DeleteMapping("/{id}")
    public LimitOrder cancel(HttpSession session, @PathVariable("id") UUID id) {
        return execution.cancel(owner(session), id);
    }
}
